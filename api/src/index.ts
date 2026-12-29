import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import authRoutes from "./routes/auth.routes";
import setsRoutes from "./routes/sets.routes";
import foldersRoutes from "./routes/folders.routes";
import studyRoutes from "./routes/study.routes";
import meRoutes from "./routes/me.routes";
import progressRoutes from "./routes/progress.routes";
import { AppError } from "./utils/errors";

const app = new Hono();

// Middleware
app.use("*", logger());
app.use(
  "*",
  cors({
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    credentials: true,
  }),
);

// Health check
app.get("/health", (c) => {
  return c.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Routes
app.route("/api/auth", authRoutes);
app.route("/api/sets", setsRoutes);
app.route("/api/folders", foldersRoutes);
app.route("/api/study", studyRoutes);
app.route("/api/me", meRoutes);
app.route("/api/progress", progressRoutes);

// 404 handler
app.notFound((c) => {
  return c.json({ error: "Not found" }, 404);
});

// Error handler
app.onError((err, c) => {
  console.error("Error:", err);

  if (err instanceof AppError) {
    return c.json(
      {
        error: err.message,
        code: err.code,
      },
      err.statusCode,
    );
  }

  return c.json(
    {
      error: "Internal server error",
      message: err.message,
    },
    500,
  );
});

const PORT = parseInt(process.env.PORT || "3001", 10);

console.log(`🚀 Server starting on http://localhost:${PORT}`);

export default {
  port: PORT,
  fetch: app.fetch,
};
