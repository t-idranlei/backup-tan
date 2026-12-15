const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Admin } = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || process.env.JWT_BACKUP;
const JWT_BACKUP = process.env.JWT_BACKUP;
const JWT_EXPIRES = '1h';   // absolute 1 hour

const sanitizeAdmin = (admin) => ({
    id: admin.id,
    full_name: admin.full_name,
    username: admin.username,
    email: admin.email,
    role: admin.role,
    site: admin.site,
    must_change_password: admin.must_change_password,
    is_active: admin.is_active,
    last_login: admin.last_login,
});

const login = async (username, password) => {
    if (!username || !password) {
        const err = new Error('Username and password are required');
        err.status = 400;
        throw err;
    }

    const admin = await Admin.findOne({ where: { username } });

    if (!admin || !admin.is_active) {
        const err = new Error('Invalid credentials');
        err.status = 401;
        throw err;
    }

    const ok = await bcrypt.compare(password, admin.password_hash);
    if (!ok) {
        const err = new Error('Invalid credentials');
        err.status = 401;
        throw err;
    }

    await admin.update({ last_login: new Date() });

    const token = jwt.sign(
        {
            id: admin.id,
            username: admin.username,
            role: admin.role,
            site: admin.site,
        },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES }
    );

    return {
        admin: sanitizeAdmin(admin),
        token,
    };
};

const changePassword = async (adminId, currentPassword, newPassword) => {
    if (!currentPassword || !newPassword) {
        const err = new Error('Current and new password are required');
        err.status = 400;
        throw err;
    }

    if (newPassword.length < 8) {
        const err = new Error('New password must be at least 8 characters');
        err.status = 400;
        throw err;
    }

    const admin = await Admin.findByPk(adminId);
    if (!admin) {
        const err = new Error('Admin not found');
        err.status = 404;
        throw err;
    }

    const ok = await bcrypt.compare(currentPassword, admin.password_hash);
    if (!ok) {
        const err = new Error('Current password is incorrect');
        err.status = 401;
        throw err;
    }

    const isSame = await bcrypt.compare(newPassword, admin.password_hash);
    if (isSame) {
        const err = new Error('New password must be different from current');
        err.status = 400;
        throw err;
    }

    admin.password_hash = await bcrypt.hash(newPassword, 10);
    admin.must_change_password = false;
    await admin.save();

    return sanitizeAdmin(admin);
};

const getMe = async (adminId) => {
    const admin = await Admin.findByPk(adminId);
    if (!admin || !admin.is_active) {
        const err = new Error('Admin not found');
        err.status = 404;
        throw err;
    }
    return sanitizeAdmin(admin);
};

const comparePassword = async (admin, password) => {
    return await bcrypt.compare(password, admin.password_hash);
};

module.exports = {
    login,
    changePassword,
    getMe,
    sanitizeAdmin,
    comparePassword,
    JWT_SECRET,
    // JWT_BACKUP,
};