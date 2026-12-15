const express = require("express");
const router = express.Router();
const {
  getSummary,
  getMonthlyTrend,
  getStatusBreakdown,
  getByDepartment,
  getBySite,
  getDailyIssuance,
  getExpiryPipeline,
} = require("../controllers/reportController");
const { protect } = require("../middleware/auth");

router.get("/summary", protect, getSummary);
router.get("/monthly-trend", protect, getMonthlyTrend);
router.get("/status-breakdown", protect, getStatusBreakdown);
router.get("/by-department", protect, getByDepartment);
router.get("/by-site", protect, getBySite);
router.get("/daily-issuance", protect, getDailyIssuance);
router.get("/expiry-pipeline", protect, getExpiryPipeline);

module.exports = router;