const { Setting, Admin } = require('../models');
const path = require('path');
const fs = require('fs');

const PRINT_KEYS = ['print.printer_name', 'print.auto_refresh_sec', 'print.expiry_reminder'];

const getPrintStation = async (req, res) => {
    try {
        const rows = await Setting.findAll({
            where: { key_name: PRINT_KEYS },
        });

        const map = {};
        rows.forEach(r => { map[r.key_name] = r.value; });

        res.json({
            success: true,
            data: {
                printer_name: map['print.printer_name'] || '',
                auto_refresh_sec: parseInt(map['print.auto_refresh_sec'] || '5', 10),
                expiry_reminder: map['print.expiry_reminder'] === 'true',
            },
        });
    } catch (error) {
        console.error('Get Print Station Error:', error.message);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

const updatePrintStation = async (req, res) => {
    try {
        const { printer_name, auto_refresh_sec, expiry_reminder } = req.body;

        const updates = [
            { key_name: 'print.printer_name', value: printer_name, description: 'Default printer name' },
            { key_name: 'print.auto_refresh_sec', value: String(auto_refresh_sec), description: 'Auto-refresh interval in seconds' },
            { key_name: 'print.expiry_reminder', value: String(expiry_reminder), description: 'Flag IDs expiring within 7 days' },
        ];

        for (const u of updates) {
            const [row, created] = await Setting.findOrCreate({
                where: { key_name: u.key_name },
                defaults: { value: u.value, description: u.description },
            });
            if (!created) {
                row.value = u.value;
                await row.save();
            }
        }

        return getPrintStation(req, res);
    } catch (error) {
        console.error('Update Print Station Error:', error.message);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};


const uploadSignature = async (req, res) => {
    try {
        if (!req.admin?.is_dept_head) {
            return res.status(403).json({
                success: false,
                message: 'Only department heads can manage signatures',
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No signature file provided',
            });
        }

        const admin = await Admin.findByPk(req.admin.id);
        if (!admin) {
            return res.status(404).json({ success: false, message: 'Admin not found' });
        }

        if (admin.signature_url) {
            const oldPath = path.join(__dirname, '..', '..', admin.signature_url);
            if (fs.existsSync(oldPath)) {
                try { fs.unlinkSync(oldPath); } catch (e) { /* ignore */ }
            }
        }

        const newUrl = `/uploads/signatures/${req.file.filename}`;
        admin.signature_url = newUrl;
        await admin.save();

        res.json({
            success: true,
            message: 'Signature uploaded successfully',
            data: { signature_url: newUrl },
        });
    } catch (error) {
        console.error('Upload Signature Error:', error.message);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

const deleteSignature = async (req, res) => {
    try {
        if (!req.admin?.is_dept_head) {
            return res.status(403).json({
                success: false,
                message: 'Only department heads can manage signatures',
            });
        }

        const admin = await Admin.findByPk(req.admin.id);
        if (!admin) {
            return res.status(404).json({ success: false, message: 'Admin not found' });
        }

        if (admin.signature_url) {
            const filePath = path.join(__dirname, '..', '..', admin.signature_url);
            if (fs.existsSync(filePath)) {
                try { fs.unlinkSync(filePath); } catch (e) { /* ignore */ }
            }
        }

        admin.signature_url = null;
        await admin.save();

        res.json({
            success: true,
            message: 'Signature deleted',
            data: { signature_url: null },
        });
    } catch (error) {
        console.error('Delete Signature Error:', error.message);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};


const getMySettings = async (req, res) => {
    try {
        const admin = await Admin.findByPk(req.admin.id, {
            attributes: { exclude: ['password_hash'] },
        });

        if (!admin) {
            return res.status(404).json({ success: false, message: 'Admin not found' });
        }

        res.json({ success: true, data: admin });
    } catch (error) {
        console.error('Get My Settings Error:', error.message);
        res.status(500).json({ success: false, message: 'Server error' });
    }
};

module.exports = {
    getPrintStation,
    updatePrintStation,
    uploadSignature,
    deleteSignature,
    getMySettings,
};