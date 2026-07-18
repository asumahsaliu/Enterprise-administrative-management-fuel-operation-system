const jwt = require('jsonwebtoken');
const { db } = require('../data/store');

const JWT_SECRET = process.env.JWT_SECRET || 'eamfos-super-secret-key-2024';

function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: { code: 'NO_TOKEN', message: 'Authentication required.' } });
  }

  if (db.tokenDenyList.has(token)) {
    return res.status(401).json({ error: { code: 'TOKEN_REVOKED', message: 'Session has been invalidated.' } });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    req.token = token;
    next();
  } catch (err) {
    return res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token.' } });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      // Log to audit
      db.audit_logs.push({
        id: require('uuid').v4(),
        company_id: req.user?.company_id || null,
        event_type: 'ACCESS_DENIED',
        actor_user_id: req.user?.user_id || null,
        actor_role: req.user?.role || null,
        resource_type: req.path,
        resource_id: null,
        ip_address: req.ip,
        previous_values: null,
        new_values: null,
        occurred_at: new Date().toISOString()
      });
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied: insufficient permissions.' } });
    }
    next();
  };
}

module.exports = { authenticateToken, requireRole, JWT_SECRET };
