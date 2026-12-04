import mongoose from "mongoose";

export async function connectDatabase() {
  if (mongoose.connection.readyState === 1) return;

  const connection = await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 10000
  });
  console.log(`MongoDB connected: ${connection.connection.host}`);
}
