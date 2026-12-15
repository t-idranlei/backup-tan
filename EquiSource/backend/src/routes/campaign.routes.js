const express = require('express');
const campaignController = require('../controllers/campaign.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const router = express.Router();

router.use(requireAuth);
router.get('/', campaignController.list);
module.exports = router;