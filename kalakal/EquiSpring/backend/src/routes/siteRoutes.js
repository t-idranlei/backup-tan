const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { getVisibleSites } = require('../utils/siteScope');

router.get('/visible', protect, async (req, res) => {
    try {
        const sites = await getVisibleSites(req.admin);

        if (sites === null) {
            return res.json({
                success: true,
                data: ['Zapote', 'Binondo', 'Cebu', 'Legazpi'],
            });
        }

        return res.json({
            success: true,
            data: sites,
        });
    } catch (error) {
        console.error('Get Visible Sites Error:', error.message);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;