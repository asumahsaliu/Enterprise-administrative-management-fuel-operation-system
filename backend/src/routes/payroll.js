const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../data/store');
const { authenticateToken, requireRole } = require('../middleware/auth');

function calcTax(gross, brackets) {
  let tax = 0;
  for (const b of brackets) {
    if (gross > b.min) {
      const taxable = Math.min(gross, b.max === Infinity ? gross : b.max) - b.min;
      tax += taxable * b.rate;
    }
  }
  return Math.round(tax * 100) / 100;
}

function calculateNetSalary(basicSalary, allowances, overtimePay, bonuses, taxBrackets, pensionRate, loanDeductions) {
  const totalAllowances = allowances.reduce((s, a) => s + a.amount, 0);
  const gross = basicSalary + totalAllowances + overtimePay + bonuses;
  const tax = calcTax(gross, taxBrackets);
  const pension = Math.round(basicSalary * pensionRate * 100) / 100;
  const net = gross - tax - pension - loanDeductions;
  return { gross_salary: gross, income_tax: tax, pension_deduction: pension, net_salary: Math.max(0, net) };
}

// GET /payroll/runs
router.get('/runs', authenticateToken, requireRole('admin'), (req, res) => {
  const runs = db.payroll_runs.filter(r => r.company_id === req.user.company_id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
  res.json({ runs });
});

// POST /payroll/run - initiate
router.post('/run', authenticateToken, requireRole('admin'), (req, res) => {
  const { period_start, period_end, excluded_employee_ids = [] } = req.body;
  if (!period_start || !period_end) {
    return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'period_start and period_end required.' } });
  }
  const company = db.companies.find(c => c.id === req.user.company_id);
  const config = company.config;
  const activeEmps = db.employees.filter(e => e.company_id === req.user.company_id && e.employment_status === 'active');

  const runId = uuidv4();
  const entries = [];
  let totalGross = 0, totalNet = 0;

  activeEmps.forEach(emp => {
    const isExcluded = excluded_employee_ids.includes(emp.id);
    const basic = emp.job_position.includes('Administrator') ? 300000 :
      emp.job_position.includes('Officer') ? 180000 : 150000;
    const allowances = [{ type: 'Housing', amount: Math.round(basic * 0.2) },
                        { type: 'Transport', amount: Math.round(basic * 0.1) }];
    const overtime = 0, bonuses = 0, loans = 0;
    const calc = calculateNetSalary(basic, allowances, overtime, bonuses, config.taxBrackets, config.pensionRate, loans);
    const entry = {
      id: uuidv4(), run_id: runId, employee_id: emp.id,
      basic_salary: basic, allowances, overtime_pay: overtime, bonuses,
      ...calc, loan_deductions: loans, payslip_url: null,
      excluded: isExcluded,
      created_at: new Date().toISOString()
    };
    entries.push(entry);
    if (!isExcluded) {
      totalGross += calc.gross_salary;
      totalNet += calc.net_salary;
    }
  });

  const run = {
    id: runId, company_id: req.user.company_id, period_start, period_end,
    status: 'draft', initiated_by: req.user.user_id, approved_by: null,
    approval_timestamp: null, rejection_reason: null,
    excluded_employee_ids,
    total_gross: Math.round(totalGross * 100) / 100,
    total_net: Math.round(totalNet * 100) / 100,
    created_at: new Date().toISOString()
  };
  db.payroll_runs.push(run);
  entries.forEach(e => db.payroll_entries.push(e));
  res.status(201).json({ run, entries });
});

// PATCH /payroll/run/:id/entry/:entryId/toggle - exclude or include a single employee on a draft run
router.patch('/run/:id/entry/:entryId/toggle', authenticateToken, requireRole('admin'), (req, res) => {
  const run = db.payroll_runs.find(r => r.id === req.params.id && r.company_id === req.user.company_id);
  if (!run) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Payroll run not found.' } });
  if (run.status !== 'draft') return res.status(400).json({ error: { code: 'INVALID_STATE', message: 'Can only modify entries on a draft run.' } });

  const entry = db.payroll_entries.find(e => e.id === req.params.entryId && e.run_id === run.id);
  if (!entry) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Entry not found.' } });

  entry.excluded = !entry.excluded;

  // Recalculate run totals
  const allEntries = db.payroll_entries.filter(e => e.run_id === run.id);
  let totalGross = 0, totalNet = 0;
  allEntries.forEach(e => {
    if (!e.excluded) { totalGross += e.gross_salary; totalNet += e.net_salary; }
  });
  run.total_gross = Math.round(totalGross * 100) / 100;
  run.total_net = Math.round(totalNet * 100) / 100;
  run.excluded_employee_ids = allEntries.filter(e => e.excluded).map(e => e.employee_id);

  res.json({ entry, run });
});

// GET /payroll/run/:id
router.get('/run/:id', authenticateToken, requireRole('admin'), (req, res) => {
  const run = db.payroll_runs.find(r => r.id === req.params.id && r.company_id === req.user.company_id);
  if (!run) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Payroll run not found.' } });
  const entries = db.payroll_entries.filter(e => e.run_id === run.id);
  res.json({ run, entries });
});

// POST /payroll/run/:id/submit
router.post('/run/:id/submit', authenticateToken, requireRole('admin'), (req, res) => {
  const run = db.payroll_runs.find(r => r.id === req.params.id && r.company_id === req.user.company_id);
  if (!run) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Payroll run not found.' } });
  run.status = 'pending_approval';
  res.json(run);
});

// POST /payroll/run/:id/approve
router.post('/run/:id/approve', authenticateToken, requireRole('admin'), (req, res) => {
  const run = db.payroll_runs.find(r => r.id === req.params.id && r.company_id === req.user.company_id);
  if (!run) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Payroll run not found.' } });
  run.status = 'paid';
  run.approved_by = req.user.user_id;
  run.approval_timestamp = new Date().toISOString();
  db.audit_logs.push({
    id: uuidv4(), company_id: req.user.company_id, event_type: 'PAYROLL_APPROVED',
    actor_user_id: req.user.user_id, actor_role: req.user.role, resource_type: 'payroll_runs',
    resource_id: run.id, ip_address: req.ip, previous_values: null,
    new_values: { status: 'paid', total_net: run.total_net }, occurred_at: new Date().toISOString()
  });
  res.json(run);
});

// POST /payroll/run/:id/reject
router.post('/run/:id/reject', authenticateToken, requireRole('admin'), (req, res) => {
  const run = db.payroll_runs.find(r => r.id === req.params.id && r.company_id === req.user.company_id);
  if (!run) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Payroll run not found.' } });
  const { reason } = req.body;
  run.status = 'rejected';
  run.rejection_reason = reason || 'No reason provided';
  db.audit_logs.push({
    id: uuidv4(), company_id: req.user.company_id, event_type: 'PAYROLL_REJECTED',
    actor_user_id: req.user.user_id, actor_role: req.user.role, resource_type: 'payroll_runs',
    resource_id: run.id, ip_address: req.ip, previous_values: null,
    new_values: { status: 'rejected', rejection_reason: run.rejection_reason }, occurred_at: new Date().toISOString()
  });
  res.json(run);
});

// GET /payroll/payslips/:employeeId
router.get('/payslips/:employeeId', authenticateToken, (req, res) => {
  if (req.user.role === 'employee' && req.user.employee_id !== req.params.employeeId) {
    return res.status(403).json({ error: { code: 'FORBIDDEN', message: 'Access denied.' } });
  }
  const entries = db.payroll_entries.filter(e => e.employee_id === req.params.employeeId);
  const withRuns = entries.map(e => {
    const run = db.payroll_runs.find(r => r.id === e.run_id);
    return { ...e, period_start: run?.period_start, period_end: run?.period_end, run_status: run?.status };
  });
  res.json({ payslips: withRuns });
});

module.exports = router;
