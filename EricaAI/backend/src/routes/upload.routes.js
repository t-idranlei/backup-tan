import { Router } from "express";
import { uploadMany } from "../middleware/upload.middleware.js";
import { handleUpload } from "../controllers/upload.controller.js";

const router = Router();
router.post("/", uploadMany, handleUpload);
export default router;