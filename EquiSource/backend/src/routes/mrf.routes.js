const express = require('express');
const mrfController = require('../controllers/mrf.controller');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');
const { uploadMrfReason } = require('../middlewares/upload.middleware');

const router = express.Router();

router.use(requireAuth);

router.get('/', mrfController.list);
router.get('/:id', mrfController.getOne);

router.post(
  '/',
  requireRole('Requestor', 'SuperAdmin', 'SysAdmin'),
  uploadMrfReason,
  mrfController.create
);

router.post(
  '/:id/submit',
  requireRole('Requestor', 'SuperAdmin', 'SysAdmin'),
  mrfController.submit
);

router.post(
  '/:id/decide',
  requireRole('Approver', 'SuperAdmin', 'SysAdmin'),
  mrfController.decide
);

router.put(
  '/:id',
  requireRole('Requestor', 'SuperAdmin', 'SysAdmin'),
  uploadMrfReason,
  mrfController.update
);

module.exports = router;