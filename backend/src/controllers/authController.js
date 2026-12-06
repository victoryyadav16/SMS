import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { createJsonId, getJsonDatabase, saveJsonDatabase } from "../config/jsonStore.js";
import User from "../models/User.js";

function publicUser(user) {
  return {
    id: user._id || user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    class: user.class,
    subjects: user.subjects,
    assignedClasses: user.assignedClasses,
    children: user.children
  };
}

export async function login(req, res) {
  const { email, password } = req.body;
  if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }
  const isJson = process.env.DB_DRIVER === "json";
  const user = isJson
    ? getJsonDatabase().users.find((item) => item.email === email.toLowerCase().trim())
    : await User.findOne({ email: email.toLowerCase().trim() }).select("+password");
  const passwordMatches = user && (isJson
    ? await bcrypt.compare(password, user.password)
    : await user.comparePassword(password));
  if (!user || !user.isActive || !passwordMatches) {
    return res.status(401).json({ message: "Email or password is incorrect." });
  }
  const token = jwt.sign({ sub: user._id || user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
  res.json({ token, user: publicUser(user) });
}

export async function register(req, res) {
  const body = req.body || {};
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.toLowerCase().trim() : "";
  const password = body.password;
  const role = body.role;

  if (!name || !email || typeof password !== "string") {
    return res.status(400).json({ message: "Name, email and password are required." });
  }
  if (name.length > 100) {
    return res.status(400).json({ message: "Name must be 100 characters or fewer." });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: "Enter a valid email address." });
  }
  if (password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters." });
  }
  if (!["Student", "Parent"].includes(role)) {
    return res.status(400).json({ message: "Choose Student or Parent as the account type." });
  }

  const isJson = process.env.DB_DRIVER === "json";
  const existing = isJson
    ? getJsonDatabase().users.some((item) => item.email === email)
    : await User.exists({ email });
  if (existing) return res.status(409).json({ message: "An account with this email already exists." });

  let user;
  if (isJson) {
    user = {
      _id: createJsonId(),
      name,
      email,
      password: await bcrypt.hash(password, 12),
      role,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    getJsonDatabase().users.push(user);
    await saveJsonDatabase();
  } else {
    user = await User.create({ name, email, password, role });
  }

  const token = jwt.sign({ sub: user._id || user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
  return res.status(201).json({ token, user: publicUser(user) });
}

export function me(req, res) {
  res.json({ user: publicUser(req.user) });
}
