const router = require('express').Router();
const { db } = require('../data/store');
const { authenticateToken, requireRole } = require('../middleware/auth');

// Simple linear regression for demand forecast
function linearRegression(values) {
  const n = values.length;
  if (n === 0) return Array(7).fill(0);
  const xMean = (n - 1) / 2;
  const yMean = values.reduce((a, b) => a + b, 0) / n;
  let num = 0, den = 0;
  values.forEach((y, x) => { num += (x - xMean) * (y - yMean); den += (x - xMean) ** 2; });
  const slope = den === 0 ? 0 : num / den;
  const intercept = yMean - slope * xMean;
  const forecast = [];
  for (let i = 0; i < 7; i++) {
    forecast.push(Math.max(0, Math.round((intercept + slope * (n + i)) * 100) / 100));
  }
  return forecast;
}

// GET /reports/fuel-demand/:stationId
router.get('/fuel-demand/:stationId', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  const { stationId } = req.params;
  const { fuel_type = 'petrol' } = req.query;
  const today = new Date();
  const salesLast90 = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const ds = d.toISOString().split('T')[0];
    const daySales = db.fuel_sales.filter(s => s.station_id === stationId && s.fuel_type === fuel_type && s.sale_date === ds);
    salesLast90.push(daySales.reduce((a, s) => a + s.volume_litres, 0));
  }
  const forecast = linearRegression(salesLast90);
  const avgDaily = salesLast90.reduce((a, b) => a + b, 0) / salesLast90.filter(v => v > 0).length || 0;
  res.json({ station_id: stationId, fuel_type, forecast_7_days: forecast, average_daily_litres: Math.round(avgDaily) });
});

// GET /reports/station-performance
router.get('/station-performance', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  const { from, to } = req.query;
  const stations = db.fuel_stations.filter(s => s.company_id === req.user.company_id);
  const result = stations.map(station => {
    let sales = db.fuel_sales.filter(s => s.station_id === station.id);
    if (from) sales = sales.filter(s => s.sale_date >= from);
    if (to) sales = sales.filter(s => s.sale_date <= to);
    const stock = db.station_stock.filter(ss => ss.station_id === station.id);
    return {
      station_id: station.id, station_name: station.name,
      total_volume: sales.reduce((a, s) => a + s.volume_litres, 0),
      total_revenue: Math.round(sales.reduce((a, s) => a + s.total_revenue, 0) * 100) / 100,
      current_stock: stock.reduce((a, s) => a + s.current_stock, 0),
      sales_count: sales.length
    };
  });
  res.json({ stations: result });
});

// GET /reports/payroll-summary
router.get('/payroll-summary', authenticateToken, requireRole('admin'), (req, res) => {
  const runs = db.payroll_runs.filter(r => r.company_id === req.user.company_id);
  const summary = runs.map(run => {
    const entries = db.payroll_entries.filter(e => e.run_id === run.id);
    return { ...run, employee_count: entries.length, avg_net: entries.length ? Math.round(entries.reduce((a, e) => a + e.net_salary, 0) / entries.length) : 0 };
  });
  res.json({ payroll_runs: summary });
});

// GET /reports/employee-summary
router.get('/employee-summary', authenticateToken, requireRole('admin'), (req, res) => {
  const employees = db.employees.filter(e => e.company_id === req.user.company_id);
  const deptStats = {};
  employees.forEach(e => {
    if (!deptStats[e.department]) deptStats[e.department] = { total: 0, active: 0, inactive: 0, on_leave: 0 };
    deptStats[e.department].total++;
    deptStats[e.department][e.employment_status]++;
  });
  res.json({ total: employees.length, active: employees.filter(e => e.employment_status === 'active').length, by_department: deptStats });
});

// GET /reports/audit-logs
router.get('/audit-logs', authenticateToken, requireRole('admin'), (req, res) => {
  const { event_type, actor, from, to, limit = 50 } = req.query;
  let logs = db.audit_logs.filter(l => l.company_id === req.user.company_id);
  if (event_type) logs = logs.filter(l => l.event_type === event_type);
  if (actor) logs = logs.filter(l => l.actor_user_id === actor);
  if (from) logs = logs.filter(l => l.occurred_at >= from);
  if (to) logs = logs.filter(l => l.occurred_at <= to);
  logs = logs.sort((a, b) => new Date(b.occurred_at) - new Date(a.occurred_at)).slice(0, parseInt(limit));
  res.json({ total: logs.length, logs });
});

module.exports = router;
