const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET;
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1d';
const ISSUER = process.env.JWT_ISSUER || 'equisource';

if (!SECRET) {
  throw new Error('JWT_SECRET is not defined in .env');
}

function signToken(user) {
  const payload = {
    sub: user.id,
    username: user.username,
    roles: user.roles,
    department_id: user.department_id,
    department: user.department?.name,
    position: user.position,
    must_change_password: user.must_change_password,
    token_version: user.token_version,
  };
  return jwt.sign(payload, SECRET, {
    expiresIn: EXPIRES_IN,
    issuer: ISSUER,
  });
}

function verifyToken(token) {
  return jwt.verify(token, SECRET, { issuer: ISSUER });
}

module.exports = { signToken, verifyToken };
