const express = require('express');
const router = express.Router();

const settingsController = require('../controllers/settingsController');
const { protect, authorize } = require('../middleware/auth');
const { uploadSignature } = require('../middleware/upload');

router.get('/me', protect, settingsController.getMySettings);

router.get('/print-station', protect, settingsController.getPrintStation);
router.put(
    '/print-station',
    protect,
    authorize('super_admin'),
    settingsController.updatePrintStation
);

router.post(
    '/signature',
    protect,
    uploadSignature.single('signature'),
    settingsController.uploadSignature
);
router.delete('/signature', protect, settingsController.deleteSignature);

module.exports = router;