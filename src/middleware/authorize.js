/**
 * Role hierarchy: viewer < analyst < admin
 *
 * Usage:
 *   authorize('admin')           — only admins
 *   authorize('analyst', 'admin') — analyst or admin
 */
const ROLE_LEVEL = {
  viewer: 1,
  analyst: 2,
  admin: 3,
};

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Not authenticated.' });
    }

    const userLevel = ROLE_LEVEL[req.user.role] || 0;
    const hasAccess = allowedRoles.some(
      (role) => userLevel >= ROLE_LEVEL[role]
    );

    if (!hasAccess) {
      return res.status(403).json({
        error: `Access denied. Required role: ${allowedRoles.join(' or ')}.`,
      });
    }

    next();
  };
};

module.exports = authorize;
