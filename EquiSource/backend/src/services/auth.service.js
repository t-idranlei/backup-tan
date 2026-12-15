const db = require('../models');
const { comparePassword, hashPassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const { Op } = require('sequelize');

async function login({ username, password }) {
  // Type check (M15) — prevent bcrypt crash on non-string password
  if (!username || !password) {
    const err = new Error('Username and password are required');
    err.statusCode = 400;
    throw err;
  }
  if (typeof username !== 'string' || typeof password !== 'string') {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }

  const user = await db.User.findOne({
    where: {
      [Op.or]: [{ username }, { email: username }],
    },
    include: [{ model: db.Department, as: 'department', attributes: ['id', 'name'] }],
  });

  // Dummy hash to equalize timing when user doesn't exist (M15)
  // bcrypt compare against a precomputed hash of a random string
  const DUMMY_HASH = '$2b$10$CwTycUXWue0Thq9StjUM0uJ8.Ue3p8gL4vD0D1V9Qb2fX5Z8yN1K6';
  if (!user) {
    await comparePassword(password, DUMMY_HASH);
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }

  // Inactive check must come AFTER password compare to avoid leaking
  // whether an account exists in a deactivated state (M15)
  const ok = await comparePassword(password, user.password);

  if (!user.is_active || !ok) {
    const err = new Error('Invalid credentials');
    err.statusCode = 401;
    throw err;
  }

  const token = signToken({
    id: user.id,
    roles: user.roles,
    department_id: user.department_id,
    position: user.position,
    token_version: user.token_version,
  });

  return {
    user: toSafeUser(user),
    token,
  };
}

async function changePassword({ userId, currentPassword, newPassword }) {
  if (!currentPassword || !newPassword) {
    const err = new Error('Current and new password are required');
    err.statusCode = 400;
    throw err;
  }

  if (newPassword.length < 8) {
    const err = new Error('New password must be at least 8 characters');
    err.statusCode = 400;
    throw err;
  }

  if (currentPassword === newPassword) {
    const err = new Error('New password must be different from current password');
    err.statusCode = 400;
    throw err;
  }

  const user = await db.User.findByPk(userId);
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }

  const ok = await comparePassword(currentPassword, user.password);
  if (!ok) {
    const err = new Error('Current password is incorrect');
    err.statusCode = 400; // (Ito yung H5 fix natin)
    throw err;
  }

  user.password = await hashPassword(newPassword);
  user.must_change_password = false;

  // M4 Fix: Invalidate old tokens upon password change
  user.token_version += 1;

  await user.save();

  return { success: true };
}

async function getCurrentUser(userId) {
  const user = await db.User.findByPk(userId);
  if (!user) {
    const err = new Error('User not found');
    err.statusCode = 404;
    throw err;
  }
  return toSafeUser(user);
}

function toSafeUser(user) {
  const obj = user.toJSON ? user.toJSON() : { ...user };
  delete obj.password;
  return obj;
}

async function logout(userId) {
  await db.User.increment('token_version', { where: { id: userId } });
  return { success: true };
}

module.exports = {
  login,
  changePassword,
  getCurrentUser,
  logout,
};
