const express = require('express');
const positionController = require('../controllers/position.controller');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');
const { uploadJobDescription } = require('../middlewares/upload.middleware');

const router = express.Router();

router.use(requireAuth);

router.get('/', positionController.list);
router.get('/:id', positionController.getOne);
router.get('/:id/upload', requireAuth, positionController.downloadJD);

// router.post('/', requireRole('Requestor', 'SuperAdmin', 'SysAdmin'), positionController.create);

router.put('/:id', requireRole('Requestor', 'SuperAdmin', 'SysAdmin'), positionController.update);

router.delete(
  '/:id',
  requireRole('Requestor', 'Approver', 'SuperAdmin', 'SysAdmin'),
  positionController.remove
);

router.post(
  '/:id/upload',
  requireRole('Requestor', 'SuperAdmin', 'SysAdmin'),
  uploadJobDescription,
  positionController.uploadDescription
);

module.exports = router;
