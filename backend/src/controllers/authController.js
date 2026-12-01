import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { getJsonDatabase } from "../config/jsonStore.js";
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

export function me(req, res) {
  res.json({ user: publicUser(req.user) });
}
