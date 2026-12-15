import "dotenv/config";
import express from "express";
import cors from "cors";
import morgan from "morgan";
import uploadRoutes from "./routes/upload.routes.js";
import soaRoutes from "./routes/soa.routes.js";
import exportRoutes from "./routes/export.routes.js";
import documentRoutes from "./routes/document.routes.js";
import docsRoutes from "./routes/docs.routes.js";
import batchRoutes from "./routes/batch.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { UPLOAD_DIR } from "./middleware/upload.middleware.js";

const app = express();

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(morgan("dev"));

// 1. Health check
app.get("/api/health", (req, res) =>
  res.json({ status: "ok", service: "erica-backend" })
);

// 2. Static Files (Ilagay muna bago ang routes para siguradong mababasa yung images)
app.use("/api/uploads", express.static(UPLOAD_DIR, { maxAge: "1h" }));

// 3. API Routes
app.use("/api/upload", uploadRoutes);
app.use("/api/soa", soaRoutes);
app.use("/api/export", exportRoutes);
app.use("/api/lines", documentRoutes);
app.use("/api/documents", docsRoutes);
app.use("/api/batches", batchRoutes);

// 4. Error Handler (dapat laging huli)
app.use(errorHandler);

export default app;