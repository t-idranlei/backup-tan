const express = require('express');
const router = express.Router();
const applicantController = require('../controllers/applicantController');
const aiController = require('../controllers/aiController');
const importController = require('../controllers/importController');
const auth = require('../middlewares/auth');
const siteScope = require('../middlewares/siteScope');
const { requireRole } = require('../middlewares/rbac');
const { cvUpload } = require('../middlewares/cvUpload');
const csvUpload = require('../middlewares/csvUpload');

router.use(auth);
router.use(siteScope);

router.get('/search', applicantController.search);
// Accepts JSON, or multipart/form-data with an optional "cv" file.

router.get('/import/template', importController.getTemplate);
router.post('/import/check', csvUpload, importController.check);
router.post('/import/commit', csvUpload, importController.commit);

router.post('/pool', requireRole('super_admin', 'admin', 'recruiter'), cvUpload, applicantController.pool);

router.post('/parse-cv', auth, cvUpload, aiController.parseCv);

module.exports = router;