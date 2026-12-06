import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { connectDatabase } from "./config/db.js";
import { createJsonId, getJsonDatabase, initializeJsonDatabase, saveJsonDatabase } from "./config/jsonStore.js";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import authRoutes from "./routes/authRoutes.js";
import { authenticate } from "./middleware/auth.js";
import { errorHandler, notFound } from "./middleware/errors.js";

const dbDriver = process.env.DB_DRIVER || (process.env.NODE_ENV === "production" ? "mongo" : "json");
process.env.DB_DRIVER = dbDriver;

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan("dev"));
app.use("/api/auth/login", rateLimit({ windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false }));
app.use("/api/auth/register", rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false }));
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);

async function initializeApp() {
  if (!["json", "mongo"].includes(dbDriver)) {
    throw new Error("DB_DRIVER must be either 'json' or 'mongo'.");
  }
  if (dbDriver === "json" && process.env.NODE_ENV === "production") {
    throw new Error("JSON file storage is for local development only. Set DB_DRIVER=mongo for deployment.");
  }
  if (dbDriver === "mongo" && !process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI must be configured when DB_DRIVER=mongo.");
  }
  if (!process.env.JWT_SECRET && dbDriver === "json" && process.env.NODE_ENV !== "production") {
    process.env.JWT_SECRET = "local-development-only-school-app-secret";
    console.warn("Using a local-only JWT secret. Configure JWT_SECRET before deployment.");
  }
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET must be configured.");
  }
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error("JWT_SECRET must be at least 32 characters.");
  }

  if (dbDriver === "json") {
    await initializeJsonDatabase();
  } else {
    await connectDatabase();
  }

  const adminEmail = process.env.ADMIN_EMAIL || (dbDriver === "json" ? "admin@school.local" : "");
  const adminPassword = process.env.ADMIN_PASSWORD || (dbDriver === "json" ? "ChangeMe123!" : "");
  if (adminEmail && adminPassword) {
    if (dbDriver === "json") {
      const users = getJsonDatabase().users;
      const existing = users.find((user) => user.email === adminEmail.toLowerCase());
      if (!existing) {
        users.push({
          _id: createJsonId(),
          name: process.env.ADMIN_NAME || "School Administrator",
          email: adminEmail.toLowerCase(),
          password: await bcrypt.hash(adminPassword, 12),
          role: "Admin",
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        });
        await saveJsonDatabase();
        console.log(`Initial administrator created: ${adminEmail}`);
        if (!process.env.ADMIN_PASSWORD) console.log(`Local development password: ${adminPassword}`);
      }
    } else {
      const existing = await User.findOne({ email: adminEmail.toLowerCase() });
      if (!existing) {
        await User.create({
          name: process.env.ADMIN_NAME || "Administrator",
          email: adminEmail,
          password: adminPassword,
          role: "Admin"
        });
        console.log(`Initial administrator created: ${adminEmail}`);
      }
    }
  }

  const resourceRoutes = dbDriver === "json"
    ? (await import("./routes/jsonResourceRoutes.js")).default
    : (await import("./routes/resourceRoutes.js")).default;
  app.use("/api", authenticate, resourceRoutes);
  app.use(notFound);
  app.use(errorHandler);
}

let initialization;
function initialize() {
  if (!initialization) {
    initialization = initializeApp().catch((error) => {
      initialization = undefined;
      throw error;
    });
  }
  return initialization;
}

async function start() {
  await initialize();
  const port = Number(process.env.PORT) || 5000;
  const host = dbDriver === "json" && process.env.NODE_ENV !== "production" ? "127.0.0.1" : undefined;
  app.listen(port, host, () => console.log(`School Management API listening on ${host || "0.0.0.0"}:${port} (${dbDriver})`));
}

export default async function handler(req, res) {
  if (req.url === "/api/health" || req.url?.startsWith("/api/health?")) {
    try {
      await initialize();
      return res.status(200).json({ status: "ok", dbDriver, database: "ready" });
    } catch (error) {
      console.error("Health check initialization failed:", error);
      return res.status(503).json({ status: "unavailable", dbDriver, database: "unavailable" });
    }
  }

  try {
    await initialize();
  } catch (error) {
    console.error("Server initialization failed:", error);
    return res.status(500).json({ message: "Server initialization failed." });
  }
  return app(req, res);
}

if (!process.env.VERCEL) {
  start().catch((error) => {
    console.error("Server startup failed:", error);
    process.exitCode = 1;
  });
}
