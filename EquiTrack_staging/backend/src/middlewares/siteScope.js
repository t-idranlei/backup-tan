function siteScope(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ error: 'Not authenticated' });
  }

  // super_admin sees all sites
  if (req.user.role === 'super_admin') {
    req.siteScope = null; // no filter
  } else {
    req.siteScope = req.user.site_id; // filter by user's site
  }

  next();
}

module.exports = siteScope;