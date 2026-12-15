const jwt = require('jsonwebtoken');
const { Admin } = require('../models');

const protect = async (req, res, next) => {
    try {
        let token;

        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized. Please login.'
            });
        }

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        const admin = await Admin.findOne({
            where: { id: decoded.id },
            attributes: { exclude: ['password_hash'] }
        });

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: 'Admin not found'
            });
        }

        if (!admin.is_active) {
            return res.status(401).json({
                success: false,
                message: 'Admin account is deactivated'
            });
        }

        req.admin = admin;
        next();
    } catch (error) {
        console.error('Auth Error:', error.message);

        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({
                success: false,
                message: 'Invalid token'
            });
        }

        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                success: false,
                message: 'Token expired. Please login again.'
            });
        }

        res.status(401).json({
            success: false,
            message: 'Authentication error'
        });
    }
};

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.admin) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized'
            });
        }

        if (!roles.includes(req.admin.role)) {
            return res.status(403).json({
                success: false,
                message: `Role ${req.admin.role} is not authorized for this action`
            });
        }

        next();
    };
};

const requirePasswordChanged = (req, res, next) => {
    if (req.admin?.must_change_password) {
        return res.status(403).json({
            success: false,
            code: 'MUST_CHANGE_PASSWORD',
            message: 'You must change your password before continuing'
        });
    }
    next();
};

const siteScope = (req) => {
    if (!req.admin) return {};
    if (req.admin.role === 'super_admin') return {};
    return { site: req.admin.site };
};

module.exports = { protect, authorize, requirePasswordChanged, siteScope };