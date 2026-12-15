import mongoose from "mongoose";

export async function connectDatabase(uri = process.env.MONGODB_URI) {
  if (!uri) throw new Error("MONGODB_URI is missing. Create backend/.env from .env.example.");
  if (uri.includes("DB_USER") || uri.includes("example.mongodb.net")) throw new Error("Replace the example MONGODB_URI with your real MongoDB Atlas connection string.");
  mongoose.set("strictQuery", true);
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10,
  });
  return mongoose.connection;
}
