const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Admin, AuditLog } = require('../models');
const { comparePassword } = require('../services/authService');

const generateToken = (admin) => {
    return jwt.sign(
        { id: admin.id, username: admin.username, role: admin.role, site: admin.site },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRE || '7d' }
    );
};

const login = async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                success: false,
                message: 'Please provide username and password'
            });
        }

        const admin = await Admin.findOne({ where: { username } });

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        if (!admin.is_active) {
            return res.status(401).json({
                success: false,
                message: 'Account is deactivated'
            });
        }

        const isMatch = await comparePassword(admin, password);

        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Invalid credentials'
            });
        }

        await admin.update({ last_login: new Date() });

        await AuditLog.create({
            admin_id: admin.id,
            action: 'LOGIN',
            details: { username: admin.username },
            ip_address: req.ip || req.connection.remoteAddress
        });

        const token = generateToken(admin);
        const adminData = admin.toJSON();
        delete adminData.password_hash;

        res.json({
            success: true,
            data: { admin: adminData, token }
        });

    } catch (error) {
        console.error('Login Error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Server error during login'
        });
    }
};

const getMe = async (req, res) => {
    try {
        const admin = await Admin.findOne({
            where: { id: req.admin.id },
            attributes: { exclude: ['password_hash'] }
        });

        res.json({
            success: true,
            data: admin
        });
    } catch (error) {
        console.error('Get Profile Error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Server error'
        });
    }
};

const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({
                success: false,
                message: 'Current and new password are required'
            });
        }

        if (newPassword.length < 8) {
            return res.status(400).json({
                success: false,
                message: 'New password must be at least 8 characters'
            });
        }

        const admin = await Admin.findByPk(req.admin.id);
        if (!admin) {
            return res.status(404).json({
                success: false,
                message: 'Admin not found'
            });
        }

        const isMatch = await comparePassword(admin, currentPassword);
        if (!isMatch) {
            return res.status(401).json({
                success: false,
                message: 'Current password is incorrect'
            });
        }

        const isSame = await comparePassword(admin, newPassword);
        if (isSame) {
            return res.status(400).json({
                success: false,
                message: 'New password must be different from current'
            });
        }

        admin.password_hash = await bcrypt.hash(newPassword, 10);
        admin.must_change_password = false;
        await admin.save();

        await AuditLog.create({
            admin_id: admin.id,
            action: 'CHANGE_PASSWORD',
            details: { username: admin.username },
            ip_address: req.ip || req.connection.remoteAddress
        });

        const adminData = admin.toJSON();
        delete adminData.password_hash;

        res.json({
            success: true,
            message: 'Password changed successfully',
            data: adminData
        });

    } catch (error) {
        console.error('Change Password Error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Server error during password change'
        });
    }
};

const logout = async (req, res) => {
    try {
        await AuditLog.create({
            admin_id: req.admin.id,
            action: 'LOGOUT',
            details: { username: req.admin.username },
            ip_address: req.ip || req.connection.remoteAddress
        });

        res.json({
            success: true,
            message: 'Logged out successfully'
        });
    } catch (error) {
        console.error('Logout Error:', error.message);
        res.status(500).json({
            success: false,
            message: 'Server error during logout'
        });
    }
};

module.exports = { login, getMe, changePassword, logout };