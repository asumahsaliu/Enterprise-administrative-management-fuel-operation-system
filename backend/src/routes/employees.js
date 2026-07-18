const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../data/store');
const { authenticateToken, requireRole } = require('../middleware/auth');

// GET /employees - list/search
router.get('/', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  let employees = db.employees.filter(e => e.company_id === req.user.company_id);
  const { search, department, status } = req.query;
  if (search) {
    const q = search.toLowerCase();
    employees = employees.filter(e =>
      e.full_name.toLowerCase().includes(q) ||
      e.employee_code.toLowerCase().includes(q) ||
      e.department.toLowerCase().includes(q)
    );
  }
  if (department) employees = employees.filter(e => e.department === department);
  if (status) employees = employees.filter(e => e.employment_status === status);
  res.json({ total: employees.length, employees });
});

// GET /employees/:id
router.get('/:id', authenticateToken, (req, res) => {
  const emp = db.employees.find(e => e.id === req.params.id && e.company_id === req.user.company_id);
  if (!emp) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Employee not found.' } });
  if (req.user.role === 'employee' && emp.user_id !== req.user.user_id) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied.' } });
  }
  res.json(emp);
});

// POST /employees - register
router.post('/', authenticateToken, requireRole('admin'), (req, res) => {
  const { full_name, date_of_birth, national_id, contact_phone, contact_email,
    department, job_position, employment_start, user_id } = req.body;

  if (!full_name || !national_id || !department || !job_position) {
    return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'full_name, national_id, department, job_position required.' } });
  }
  // Duplicate NID check
  const dup = db.employees.find(e => e.national_id === national_id && e.company_id === req.user.company_id);
  if (dup) {
    return res.status(409).json({ error: { code: 'DUPLICATE_NID', message: `National ID already exists for employee ${dup.employee_code}` } });
  }
  const now = new Date();
  const month = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const seq = String(db.employees.filter(e => e.company_id === req.user.company_id).length + 1).padStart(5, '0');
  const employee_code = `EMP-PCE-${month}-${seq}`;
  const newEmp = {
    id: uuidv4(), company_id: req.user.company_id,
    user_id: user_id || null, employee_code, full_name,
    date_of_birth: date_of_birth || null, national_id,
    contact_phone: contact_phone || null, contact_email: contact_email || null,
    department, job_position,
    employment_start: employment_start || now.toISOString().split('T')[0],
    employment_status: 'active', photo_url: null, created_at: now.toISOString()
  };
  db.employees.push(newEmp);
  db.audit_logs.push({
    id: uuidv4(), company_id: req.user.company_id, event_type: 'EMPLOYEE_CREATED',
    actor_user_id: req.user.user_id, actor_role: req.user.role, resource_type: 'employees',
    resource_id: newEmp.id, ip_address: req.ip, previous_values: null,
    new_values: { employee_code, full_name, department }, occurred_at: now.toISOString()
  });
  res.status(201).json(newEmp);
});

// PUT /employees/:id - update
router.put('/:id', authenticateToken, requireRole('admin'), (req, res) => {
  const emp = db.employees.find(e => e.id === req.params.id && e.company_id === req.user.company_id);
  if (!emp) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Employee not found.' } });
  const prev = { ...emp };
  const allowed = ['full_name','date_of_birth','contact_phone','contact_email','department','job_position','employment_status'];
  allowed.forEach(f => { if (req.body[f] !== undefined) emp[f] = req.body[f]; });
  db.audit_logs.push({
    id: uuidv4(), company_id: req.user.company_id, event_type: 'EMPLOYEE_UPDATED',
    actor_user_id: req.user.user_id, actor_role: req.user.role, resource_type: 'employees',
    resource_id: emp.id, ip_address: req.ip, previous_values: prev, new_values: { ...emp },
    occurred_at: new Date().toISOString()
  });
  res.json(emp);
});

// PATCH /employees/:id/status
router.patch('/:id/status', authenticateToken, requireRole('admin'), (req, res) => {
  const emp = db.employees.find(e => e.id === req.params.id && e.company_id === req.user.company_id);
  if (!emp) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Employee not found.' } });
  const { status } = req.body;
  if (!['active','inactive','on_leave'].includes(status)) {
    return res.status(400).json({ error: { code: 'INVALID_STATUS', message: 'Status must be active, inactive, or on_leave.' } });
  }
  emp.employment_status = status;
  if (status === 'inactive') {
    const user = db.users.find(u => u.id === emp.user_id);
    if (user) user.is_active = false;
  }
  res.json(emp);
});

module.exports = router;
