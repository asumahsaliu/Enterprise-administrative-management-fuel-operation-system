const router = require('express').Router();
const { db } = require('../data/store');
const { authenticateToken, requireRole } = require('../middleware/auth');

// GET /dashboard/admin
router.get('/admin', authenticateToken, requireRole('admin'), (req, res) => {
  const cid = req.user.company_id;
  const employees = db.employees.filter(e => e.company_id === cid);
  const activeEmps = employees.filter(e => e.employment_status === 'active');

  const deptCounts = {};
  employees.forEach(e => { deptCounts[e.department] = (deptCounts[e.department] || 0) + 1; });

  const payrollRuns = db.payroll_runs.filter(r => r.company_id === cid);
  const lastPaidRun = payrollRuns.filter(r => r.status === 'paid').sort((a, b) => new Date(b.approval_timestamp) - new Date(a.approval_timestamp))[0];
  const pendingApprovals = payrollRuns.filter(r => r.status === 'pending_approval').length;

  const depots = db.fuel_depots.filter(d => d.company_id === cid);
  const depotStockSummary = {};
  depots.forEach(d => {
    db.depot_stock.filter(s => s.depot_id === d.id).forEach(s => {
      depotStockSummary[s.fuel_type] = (depotStockSummary[s.fuel_type] || 0) + s.current_stock;
    });
  });

  const stations = db.fuel_stations.filter(s => s.company_id === cid);
  const stationStockSummary = {};
  stations.forEach(s => {
    db.station_stock.filter(ss => ss.station_id === s.id).forEach(ss => {
      stationStockSummary[ss.fuel_type] = (stationStockSummary[ss.fuel_type] || 0) + ss.current_stock;
    });
  });

  // 30-day sales trend
  const today = new Date();
  const salesTrend = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const daySales = db.fuel_sales.filter(s => s.sale_date === dateStr);
    salesTrend.push({ date: dateStr, revenue: daySales.reduce((s, r) => s + r.total_revenue, 0), volume: daySales.reduce((s, r) => s + r.volume_litres, 0) });
  }

  // Monthly payroll trend (last 6 months)
  const payrollTrend = payrollRuns.filter(r => r.status === 'paid').map(r => ({ period: r.period_start, total_net: r.total_net, total_gross: r.total_gross }));

  // Low stock alerts
  const lowStockAlerts = [];
  db.depot_stock.forEach(s => { if (s.current_stock <= s.reorder_threshold) lowStockAlerts.push({ type: 'depot', fuel_type: s.fuel_type, current_stock: s.current_stock, threshold: s.reorder_threshold }); });
  db.station_stock.forEach(s => { if (s.current_stock <= s.reorder_threshold) lowStockAlerts.push({ type: 'station', station_id: s.station_id, fuel_type: s.fuel_type, current_stock: s.current_stock, threshold: s.reorder_threshold }); });

  const recentAuditLogs = db.audit_logs.filter(l => l.company_id === cid).sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at)).slice(0, 10);

  res.json({
    employees: { total: employees.length, active: activeEmps.length, by_department: deptCounts },
    payroll: { last_run: lastPaidRun, pending_approvals: pendingApprovals, trend: payrollTrend },
    fuel: { depot_stock: depotStockSummary, station_stock: stationStockSummary, sales_trend: salesTrend, low_stock_alerts: lowStockAlerts },
    assets: { total: db.assets.filter(a => a.company_id === cid).length },
    transfers: { in_transit: db.stock_transfers.filter(t => t.company_id === cid && t.status === 'in_transit').length },
    recent_alerts: recentAuditLogs
  });
});

// GET /dashboard/manager
router.get('/manager', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  const stations = db.fuel_stations.filter(s =>
    s.company_id === req.user.company_id &&
    (req.user.role === 'admin' || s.manager_id === req.user.user_id)
  );
  const stationIds = stations.map(s => s.id);

  const stationData = stations.map(station => {
    const stock = db.station_stock.filter(ss => ss.station_id === station.id);
    const today = new Date().toISOString().split('T')[0];
    const todaySales = db.fuel_sales.filter(s => s.station_id === station.id && s.sale_date === today);
    const last30Sales = db.fuel_sales.filter(s => s.station_id === station.id);
    const trend = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const ds = d.toISOString().split('T')[0];
      const ds_sales = db.fuel_sales.filter(s => s.station_id === station.id && s.sale_date === ds);
      trend.push({ date: ds, volume: ds_sales.reduce((a, s) => a + s.volume_litres, 0), revenue: ds_sales.reduce((a, s) => a + s.total_revenue, 0) });
    }
    return { ...station, stock, today_revenue: todaySales.reduce((a, s) => a + s.total_revenue, 0), today_volume: todaySales.reduce((a, s) => a + s.volume_litres, 0), sales_trend: trend };
  });

  const pendingTransfers = db.stock_transfers.filter(t => stationIds.includes(t.destination_station_id) && t.status === 'in_transit');
  const pendingLeaves = db.leave_requests.filter(r => r.status === 'pending');

  res.json({ stations: stationData, pending_transfers: pendingTransfers, pending_leaves: pendingLeaves });
});

// GET /dashboard/employee
router.get('/employee', authenticateToken, (req, res) => {
  const empId = req.user.employee_id;
  const employee = db.employees.find(e => e.id === empId);
  if (!employee) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Employee record not found.' } });

  const leaveBalances = db.leave_balances.filter(b => b.employee_id === empId);
  const leaveRequests = db.leave_requests.filter(r => r.employee_id === empId);
  const attendance = db.attendance_records.filter(r => r.employee_id === empId).slice(-30);
  const payEntries = db.payroll_entries.filter(e => e.employee_id === empId);
  const payWithRuns = payEntries.map(e => {
    const run = db.payroll_runs.find(r => r.id === e.run_id);
    return { ...e, period_start: run?.period_start, period_end: run?.period_end, run_status: run?.status };
  });
  const bankAccount = db.employee_bank_accounts.find(b => b.employee_id === empId && b.is_primary);
  const notifications = db.notifications.filter(n => n.user_id === req.user.user_id).slice(-10);

  const currentMonth = payWithRuns.find(p => p.period_start?.startsWith(new Date().toISOString().slice(0, 7)));
  const ytdEarnings = payWithRuns.filter(p => p.run_status === 'paid' && p.period_start?.startsWith(new Date().getFullYear().toString())).reduce((s, p) => s + p.net_salary, 0);

  res.json({ employee, leave_balances: leaveBalances, leave_requests: leaveRequests, attendance, payslips: payWithRuns, bank_account: bankAccount ? { ...bankAccount, account_number_enc: '****' + bankAccount.account_number_enc.slice(-4) } : null, current_month_salary: currentMonth?.net_salary || 0, ytd_earnings: ytdEarnings, notifications });
});

module.exports = router;
