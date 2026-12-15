const express = require('express');
const departmentController = require('../controllers/department.controller');
const { requireAuth } = require('../middlewares/auth.middleware');
const router = express.Router();

router.use(requireAuth);
router.get('/', departmentController.list);

module.exports = router;