import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import { connectDatabase } from "./config/database.js";
import apiRouter from "./routes/api.js";
import { ApiError } from "./utils/ApiError.js";

const app = express();
const port = Number(process.env.PORT || 5000);
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || process.env.JWT_SECRET.startsWith("REPLACE_")) {
  throw new Error("JWT_SECRET must be replaced with a random value of at least 32 characters in backend/.env.");
}
const origins = (process.env.CLIENT_URL || "http://localhost:5173").split(",").map((value) => value.trim()).filter(Boolean);

app.disable("x-powered-by");
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin(origin, callback) {
  if (!origin || origins.includes(origin)) return callback(null, true);
  return callback(new Error("This website origin is not allowed by the API."));
}, credentials: false }));
app.use(express.json({ limit: "1mb" }));
if (process.env.NODE_ENV !== "test") app.use(morgan("tiny"));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-8", legacyHeaders: false, message: { error: "Too many authentication attempts. Try again later." } }));
app.get("/", (_req, res) => res.json({ service: "GrocerFlow API", docs: "See README.md for API routes", health: "/api/health" }));
app.use("/api", apiRouter);
app.use((_req, _res, next) => next(new ApiError(404, "API route not found.")));
app.use((error, _req, res, _next) => {
  const status = Number(error.statusCode) || (error.name === "ValidationError" || error.name === "CastError" ? 400 : 500);
  if (status >= 500) console.error(error);
  res.status(status).json({ error: status === 500 ? "Internal server error. Check the backend log." : error.message, ...(error.details ? { details: error.details } : {}) });
});

let server;
try {
  await connectDatabase();
  server = app.listen(port, () => console.log(`GrocerFlow API listening on http://localhost:${port}`));
} catch (error) {
  console.error("Could not start GrocerFlow API:", error.message);
  process.exitCode = 1;
}

async function shutdown(signal) {
  console.log(`${signal} received. Shutting down GrocerFlow API...`);
  if (server) await new Promise((resolve) => server.close(resolve));
  const mongoose = await import("mongoose");
  await mongoose.default.disconnect();
  process.exit(0);
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

export default app;
