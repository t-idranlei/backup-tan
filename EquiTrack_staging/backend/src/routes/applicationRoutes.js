const express = require('express');
const router = express.Router();
const applicationController = require('../controllers/applicationController');
const aiController = require('../controllers/aiController');
const auth = require('../middlewares/auth');
const siteScope = require('../middlewares/siteScope');
const { requireRole } = require('../middlewares/rbac');

router.use(auth);
router.use(siteScope);

// By MRF
router.get('/mrf/:mrfId', applicationController.listByMrf);

// By application
router.get('/:id', applicationController.get);
router.patch('/:id/stage', applicationController.advanceStage);
router.patch('/:id/release', applicationController.release);
router.get('/:id/interview.ics', applicationController.getIcs);
router.post('/:id/schedule-interview', applicationController.scheduleInterview);
router.post('/:id/send-email', requireRole('super_admin', 'admin', 'recruiter'), applicationController.sendInterviewEmail);
router.post('/:id/move', applicationController.moveToMrf);
router.patch('/interviews/:id/verdict', applicationController.updateInterviewVerdict);
router.patch('/interviews/:id/remarks', applicationController.updateInterviewRemarks);
router.post('/interviews/:id/summarize', requireRole('super_admin', 'admin', 'recruiter'), aiController.summarizeInterview);

module.exports = router;