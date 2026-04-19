/**
 * Role-based access control middleware factory.
 * Usage: requireRole('client')  or  requireRole('client', 'freelancer')
 * Must be placed after the auth middleware so req.user is populated.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role: ${roles.join(' or ')}`,
      });
    }

    next();
  };
}

module.exports = { requireRole };
