const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../data/store');
const { authenticateToken, requireRole } = require('../middleware/auth');

// GET /assets
router.get('/', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  let assets = db.assets.filter(a => a.company_id === req.user.company_id);
  const { type, status, department } = req.query;
  if (type) assets = assets.filter(a => a.asset_type === type);
  if (status) assets = assets.filter(a => a.status === status);
  if (department) assets = assets.filter(a => a.assigned_to_department === department);
  res.json({ total: assets.length, assets });
});

// POST /assets
router.post('/', authenticateToken, requireRole('admin'), (req, res) => {
  const { asset_type, serial_number, description, purchase_date, assigned_to_department } = req.body;
  if (!asset_type || !description) return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'asset_type and description required.' } });
  const seq = String(db.assets.filter(a => a.company_id === req.user.company_id).length + 1).padStart(3, '0');
  const typeCode = { vehicle: 'VEH', fuel_truck: 'FTK', equipment: 'EQP', office_asset: 'OFF' }[asset_type] || 'AST';
  const asset_code = `AST-${typeCode}-${seq}`;
  const asset = {
    id: uuidv4(), company_id: req.user.company_id, asset_code, asset_type,
    serial_number: serial_number || null, description,
    purchase_date: purchase_date || null,
    assigned_to_employee: req.body.assigned_to_employee || null,
    assigned_to_department: assigned_to_department || null,
    status: 'active', created_at: new Date().toISOString()
  };
  db.assets.push(asset);
  db.audit_logs.push({ id: uuidv4(), company_id: req.user.company_id, event_type: 'ASSET_CREATED', actor_user_id: req.user.user_id, actor_role: req.user.role, resource_type: 'assets', resource_id: asset.id, ip_address: req.ip, previous_values: null, new_values: { asset_code, asset_type }, occurred_at: new Date().toISOString() });
  res.status(201).json(asset);
});

// PUT /assets/:id
router.put('/:id', authenticateToken, requireRole('admin'), (req, res) => {
  const asset = db.assets.find(a => a.id === req.params.id && a.company_id === req.user.company_id);
  if (!asset) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Asset not found.' } });
  const allowed = ['description', 'status', 'assigned_to_employee', 'assigned_to_department'];
  allowed.forEach(f => { if (req.body[f] !== undefined) asset[f] = req.body[f]; });
  res.json(asset);
});

// POST /assets/:id/assign
router.post('/:id/assign', authenticateToken, requireRole('admin'), (req, res) => {
  const asset = db.assets.find(a => a.id === req.params.id && a.company_id === req.user.company_id);
  if (!asset) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Asset not found.' } });
  const prev = { assigned_to_employee: asset.assigned_to_employee, assigned_to_department: asset.assigned_to_department };
  asset.assigned_to_employee = req.body.employee_id || null;
  asset.assigned_to_department = req.body.department || asset.assigned_to_department;
  db.audit_logs.push({ id: uuidv4(), company_id: req.user.company_id, event_type: 'ASSET_ASSIGNED', actor_user_id: req.user.user_id, actor_role: req.user.role, resource_type: 'assets', resource_id: asset.id, ip_address: req.ip, previous_values: prev, new_values: { assigned_to_employee: asset.assigned_to_employee }, occurred_at: new Date().toISOString() });
  res.json(asset);
});

module.exports = router;
