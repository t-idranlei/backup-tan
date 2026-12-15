const { verifyToken } = require('../utils/jwt');
const response = require('../utils/response');
const db = require('../models');

const ALLOWED_PATHS_WHEN_MUST_CHANGE = [
  '/api/auth/me',
  '/api/auth/change-password',
  '/api/auth/logout',
];

async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return response.unauthorized(res, 'Missing or malformed Authorization header');
  }

  try {
    const decoded = verifyToken(token);

    // M4: Re-check user is still active
    const user = await db.User.findByPk(decoded.sub);
    if (!user || !user.is_active) {
      return response.unauthorized(res, 'Account is inactive or not found');
    }

    // M4: Token Version Check
    if (user.token_version !== decoded.token_version) {
      return response.unauthorized(res, 'Session expired. Please log in again.');
    }

    req.user = {
      id: user.id,
      username: decoded.username,
      roles: user.roles,
      department_id: user.department_id,
      department: decoded.department,
      position: user.position,
      must_change_password: user.must_change_password,
    };

    if (
      req.user.must_change_password &&
      !ALLOWED_PATHS_WHEN_MUST_CHANGE.includes(req.originalUrl)
    ) {
      return response.forbidden(
        res,
        'You must change your password before accessing this resource.'
      );
    }

    return next();
  } catch (err) {
    return response.unauthorized(res, 'Invalid or expired token');
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return response.unauthorized(res);
    }
    const has = req.user.roles.some((r) => allowedRoles.includes(r));
    if (!has) {
      return response.forbidden(res, 'Insufficient permissions');
    }
    return next();
  };
}

module.exports = { requireAuth, requireRole };
