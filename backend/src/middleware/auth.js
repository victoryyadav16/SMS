import jwt from "jsonwebtoken";
import { getJsonDatabase } from "../config/jsonStore.js";
import User from "../models/User.js";

export async function authenticate(req, res, next) {
  const token = req.headers.authorization?.startsWith("Bearer ")
    ? req.headers.authorization.slice(7)
    : null;
  if (!token) return res.status(401).json({ message: "Authentication required." });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = process.env.DB_DRIVER === "json"
      ? getJsonDatabase().users.find((item) => item._id === payload.sub)
      : await User.findById(payload.sub);
    if (!user || !user.isActive) return res.status(401).json({ message: "Account is unavailable." });
    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return res.status(401).json({ message: "Invalid or expired token." });
    }
    next(error);
  }
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission to perform this action." });
    }
    next();
  };
}
