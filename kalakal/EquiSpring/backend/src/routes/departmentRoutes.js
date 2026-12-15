const express = require('express');
const router = express.Router();
const { Department } = require('../models');

router.get('/', async (req, res) => {
    try {
        const departments = await Department.findAll({
            order: [['name', 'ASC']]
        });
        res.json({ success: true, data: departments });
    } catch (error) {
        console.error('Get Departments Error:', error.message);
        res.status(500).json({ success: false, message: 'Server error' });
    }
});

module.exports = router;