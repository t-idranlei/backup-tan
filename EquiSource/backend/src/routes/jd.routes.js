const express = require('express');
const jdController = require('../controllers/jd.controller');
const { requireAuth, requireRole } = require('../middlewares/auth.middleware');

const router = express.Router();

router.use(requireAuth);

router.get('/', jdController.list);
router.get('/:id', jdController.getOne);

router.post('/', requireRole('Requestor', 'SuperAdmin', 'SysAdmin'), jdController.create);

router.put('/:id', requireRole('Requestor', 'SuperAdmin', 'SysAdmin'), jdController.update);

// router.post('/:id/submit', requireRole('Requestor', 'SuperAdmin', 'SysAdmin'), jdController.submit);

// router.post('/:id/decide', requireRole('Approver', 'SuperAdmin', 'SysAdmin'), jdController.decide);

router.post(
  '/:id/approve',
  requireRole('Approver', 'SuperAdmin', 'SysAdmin'),
  jdController.approve
);

module.exports = router;
