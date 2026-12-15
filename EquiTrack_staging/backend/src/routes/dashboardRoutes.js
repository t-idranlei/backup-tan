const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboardController");
const auth = require("../middlewares/auth");
const siteScope = require("../middlewares/siteScope");

router.use(auth);
router.use(siteScope);

router.get("/endorsed", dashboardController.endorsed);

module.exports = router;