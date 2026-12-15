const express = require('express');
const router = express.Router();
const mrfController = require('../controllers/mrfController');
const auth = require('../middlewares/auth');
const siteScope = require('../middlewares/siteScope');
const { requireRole } = require('../middlewares/rbac');

router.use(auth);
router.use(siteScope);

router.get('/', mrfController.list);
router.get('/:id', mrfController.get);
router.post('/:id/endorse-batch', requireRole('super_admin', 'admin', 'recruiter'), mrfController.endorseBatch);

module.exports = router;