const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { db } = require('../data/store');
const { JWT_SECRET, authenticateToken } = require('../middleware/auth');

// POST /auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'Email and password required.' } });
  }

  const user = db.users.find(u => u.email === email);
  if (!user) {
    return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } });
  }

  // Check lockout
  if (user.locked_until && new Date() < new Date(user.locked_until)) {
    return res.status(401).json({ error: { code: 'ACCOUNT_LOCKED', message: `Account locked until ${user.locked_until}` } });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    user.failed_login_count = (user.failed_login_count || 0) + 1;
    if (user.failed_login_count >= 3) {
      user.locked_until = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      user.failed_login_count = 0;
    }
    db.audit_logs.push({
      id: uuidv4(), company_id: user.company_id, event_type: 'LOGIN_FAILED',
      actor_user_id: user.id, actor_role: user.role, resource_type: 'auth',
      resource_id: null, ip_address: req.ip, previous_values: null, new_values: null,
      occurred_at: new Date().toISOString()
    });
    return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } });
  }

  // Reset on success
  user.failed_login_count = 0;
  user.locked_until = null;

  const emp = db.employees.find(e => e.user_id === user.id);
  const token = jwt.sign(
    { user_id: user.id, role: user.role, company_id: user.company_id, employee_id: emp?.id || null },
    JWT_SECRET,
    { expiresIn: '8h' }
  );

  db.audit_logs.push({
    id: uuidv4(), company_id: user.company_id, event_type: 'LOGIN',
    actor_user_id: user.id, actor_role: user.role, resource_type: 'auth',
    resource_id: null, ip_address: req.ip, previous_values: null, new_values: null,
    occurred_at: new Date().toISOString()
  });

  res.json({
    token,
    user: { id: user.id, email: user.email, role: user.role, company_id: user.company_id, employee_id: emp?.id || null, name: emp?.full_name || user.email }
  });
});

// POST /auth/logout
router.post('/logout', authenticateToken, (req, res) => {
  db.tokenDenyList.add(req.token);
  db.audit_logs.push({
    id: uuidv4(), company_id: req.user.company_id, event_type: 'LOGOUT',
    actor_user_id: req.user.user_id, actor_role: req.user.role, resource_type: 'auth',
    resource_id: null, ip_address: req.ip, previous_values: null, new_values: null,
    occurred_at: new Date().toISOString()
  });
  res.json({ message: 'Logged out successfully.' });
});

// GET /auth/me
router.get('/me', authenticateToken, (req, res) => {
  const user = db.users.find(u => u.id === req.user.user_id);
  if (!user) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'User not found.' } });
  const emp = db.employees.find(e => e.user_id === user.id);
  res.json({ id: user.id, email: user.email, role: user.role, company_id: user.company_id, employee_id: emp?.id || null, name: emp?.full_name || user.email, is_active: user.is_active });
});

module.exports = router;
