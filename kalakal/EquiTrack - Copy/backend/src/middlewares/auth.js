const { verifyToken } = require('../services/authService');
const { User, Site } = require('../models');

// Dev-only shortcut: treat every request as superadmin. Opt-in, never on by default:
// requires NODE_ENV=development AND AUTH_DEV_BYPASS=true.
const DEV_BYPASS =
  process.env.NODE_ENV === 'development' && process.env.AUTH_DEV_BYPASS === 'true';

if (DEV_BYPASS) {
  console.warn('[auth] AUTH_DEV_BYPASS is on: all requests run as superadmin');
}

async function auth(req, res, next) {
  if (DEV_BYPASS) {
    const user = await User.findOne({
      where: { username: 'superadmin' },
      include: [{ model: Site, as: 'site' }],
    });
    if (user) {
      req.user = user;
      return next();
    }
  }

  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ error: 'Missing or invalid Authorization header' });
    }

    const payload = verifyToken(token);

    const user = await User.findByPk(payload.sub, {
      include: [{ model: Site, as: 'site' }],
    });

    if (!user || !user.is_active) {
      return res.status(401).json({ error: 'User not found or inactive' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = auth;