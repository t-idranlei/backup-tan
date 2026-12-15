const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User, Site } = require('../models');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '8h';

async function login({ username, password }) {
  const user = await User.findOne({
    where: { username },
    include: [{ model: Site, as: 'site' }],
  });

  if (!user) throw new Error('Invalid credentials');
  if (!user.is_active) throw new Error('Account is inactive');

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw new Error('Invalid credentials');

  const token = jwt.sign(
    {
      sub: user.id,
      username: user.username,
      role: user.role,
      site_id: user.site_id,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      full_name: user.full_name,
      role: user.role,
      site_id: user.site_id,
      site: user.site,
      must_change_password: user.must_change_password,
    },
  };
}

async function changePassword(userId, { current_password, new_password }) {
  const user = await User.findByPk(userId);
  if (!user) throw new Error('User not found');

  const valid = await bcrypt.compare(current_password, user.password_hash);
  if (!valid) throw new Error('Current password is incorrect');

  const hash = await bcrypt.hash(new_password, 10);
  user.password_hash = hash;
  user.must_change_password = false;
  await user.save();

  return { success: true };
}

function verifyToken(token) {
  return jwt.verify(token, JWT_SECRET);
}

module.exports = { login, changePassword, verifyToken };