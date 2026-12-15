const express = require('express');
const siteController = require('../controllers/site.controller');
const { requireAuth } = require('../middlewares/auth.middleware');

const router = express.Router();

// Require auth kasi internal lang naman 'to
// router.use(requireAuth);

router.get('/', siteController.list);

module.exports = router;