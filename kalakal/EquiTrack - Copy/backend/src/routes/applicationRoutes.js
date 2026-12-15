const express = require('express');
const router = express.Router();
const applicationController = require('../controllers/applicationController');
const auth = require('../middlewares/auth');
const siteScope = require('../middlewares/siteScope');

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

module.exports = router;