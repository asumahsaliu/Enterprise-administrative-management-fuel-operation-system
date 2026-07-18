const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../data/store');
const { authenticateToken, requireRole } = require('../middleware/auth');

function haversineMetres(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// POST /attendance/clock-in
router.post('/clock-in', authenticateToken, (req, res) => {
  const { gps_lat, gps_lng, work_lat, work_lng, source } = req.body;
  const empId = req.user.employee_id;
  if (!empId) return res.status(400).json({ error: { code: 'NO_EMPLOYEE', message: 'No employee record linked.' } });

  let gps_validated = false;
  if (gps_lat && gps_lng && work_lat && work_lng) {
    const dist = haversineMetres(parseFloat(gps_lat), parseFloat(gps_lng), parseFloat(work_lat), parseFloat(work_lng));
    gps_validated = dist <= 100;
    if (!gps_validated) {
      return res.status(422).json({ error: { code: 'GPS_OUT_OF_RANGE', message: `Clock-in location is ${Math.round(dist)}m from work location (max 100m).` } });
    }
  }

  const record = {
    id: uuidv4(), employee_id: empId,
    clock_in: new Date().toISOString(), clock_out: null,
    gps_lat_in: gps_lat || null, gps_lng_in: gps_lng || null,
    gps_validated, worked_minutes: null, overtime_minutes: null,
    source: source || 'web'
  };
  db.attendance_records.push(record);
  res.status(201).json(record);
});

// POST /attendance/clock-out
router.post('/clock-out', authenticateToken, (req, res) => {
  const empId = req.user.employee_id;
  const record = db.attendance_records.filter(r => r.employee_id === empId && !r.clock_out).pop();
  if (!record) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'No open clock-in found.' } });
  record.clock_out = new Date().toISOString();
  const worked = Math.floor((new Date(record.clock_out) - new Date(record.clock_in)) / 60000);
  record.worked_minutes = worked;
  record.overtime_minutes = Math.max(0, worked - 480);
  res.json(record);
});

// GET /attendance/:employeeId
router.get('/:employeeId', authenticateToken, (req, res) => {
  if (req.user.role === 'employee' && req.user.employee_id !== req.params.employeeId) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied.' } });
  }
  const records = db.attendance_records.filter(r => r.employee_id === req.params.employeeId);
  res.json({ records });
});

// ---- LEAVE ----
router.post('/leave/requests', authenticateToken, (req, res) => {
  const { leave_type, start_date, end_date, reason } = req.body;
  if (!leave_type || !start_date || !end_date) return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'leave_type, start_date, end_date required.' } });
  const empId = req.user.employee_id;
  if (!empId) return res.status(400).json({ error: { code: 'NO_EMPLOYEE', message: 'No employee record linked.' } });

  // Overlap check
  const start = new Date(start_date);
  const end = new Date(end_date);
  const days = Math.ceil((end - start) / 86400000) + 1;

  const overlap = db.leave_requests.find(r =>
    r.employee_id === empId && r.status === 'approved' &&
    new Date(r.start_date) <= end && new Date(r.end_date) >= start
  );
  if (overlap) return res.status(422).json({ error: { code: 'LEAVE_OVERLAP', message: 'Leave period overlaps with an existing approved leave.' } });

  // Balance check (warning only, not rejection)
  const balance = db.leave_balances.find(b => b.employee_id === empId && b.leave_type === leave_type);
  const req_obj = {
    id: uuidv4(), employee_id: empId, leave_type, start_date, end_date, reason: reason || '',
    status: 'pending', reviewed_by: null, reviewed_at: null, created_at: new Date().toISOString(),
    days_requested: days, balance_warning: balance && balance.balance_days < days
  };
  db.leave_requests.push(req_obj);
  res.status(201).json(req_obj);
});

router.get('/leave/requests', authenticateToken, (req, res) => {
  let requests = db.leave_requests;
  if (req.user.role === 'employee') requests = requests.filter(r => r.employee_id === req.user.employee_id);
  res.json({ requests });
});

router.put('/leave/requests/:id/approve', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  const request = db.leave_requests.find(r => r.id === req.params.id);
  if (!request) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Leave request not found.' } });
  const { action } = req.body; // 'approve' or 'reject'
  request.status = action === 'approve' ? 'approved' : 'rejected';
  request.reviewed_by = req.user.user_id;
  request.reviewed_at = new Date().toISOString();
  if (action === 'approve') {
    const balance = db.leave_balances.find(b => b.employee_id === request.employee_id && b.leave_type === request.leave_type);
    if (balance) balance.balance_days = Math.max(0, balance.balance_days - request.days_requested);
  }
  res.json(request);
});

router.get('/leave/balance/:employeeId', authenticateToken, (req, res) => {
  if (req.user.role === 'employee' && req.user.employee_id !== req.params.employeeId) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied.' } });
  }
  const balances = db.leave_balances.filter(b => b.employee_id === req.params.employeeId);
  res.json({ balances });
});

module.exports = router;
