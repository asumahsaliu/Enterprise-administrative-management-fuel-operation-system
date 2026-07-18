const router = require('express').Router();
const { v4: uuidv4 } = require('uuid');
const { db } = require('../data/store');
const { authenticateToken, requireRole } = require('../middleware/auth');

// ---- DEPOTS ----
router.get('/depots', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  const depots = db.fuel_depots.filter(d => d.company_id === req.user.company_id);
  const result = depots.map(d => ({
    ...d, stock: db.depot_stock.filter(s => s.depot_id === d.id)
  }));
  res.json({ depots: result });
});

router.post('/depots', authenticateToken, requireRole('admin'), (req, res) => {
  const { name, location, manager_id } = req.body;
  if (!name) return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'name required.' } });
  const depot = { id: uuidv4(), company_id: req.user.company_id, name, location: location || '', manager_id: manager_id || null, created_at: new Date().toISOString() };
  db.fuel_depots.push(depot);
  for (const ft of ['petrol', 'diesel', 'gas']) {
    db.depot_stock.push({ id: uuidv4(), depot_id: depot.id, fuel_type: ft, capacity_litres: req.body[`capacity_${ft}`] || 100000, current_stock: 0, reorder_threshold: 10000, cumulative_received: 0, cumulative_dispatched: 0, recorded_losses: 0, updated_at: new Date().toISOString() });
  }
  res.status(201).json(depot);
});

router.get('/depots/:id/stock', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  const stock = db.depot_stock.filter(s => s.depot_id === req.params.id);
  res.json({ stock });
});

router.post('/depots/:id/receipts', authenticateToken, requireRole('admin'), (req, res) => {
  const { fuel_type, volume_litres } = req.body;
  if (!fuel_type || !volume_litres) return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'fuel_type and volume_litres required.' } });
  const stock = db.depot_stock.find(s => s.depot_id === req.params.id && s.fuel_type === fuel_type);
  if (!stock) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Depot stock record not found.' } });
  stock.current_stock += parseFloat(volume_litres);
  stock.cumulative_received += parseFloat(volume_litres);
  stock.updated_at = new Date().toISOString();
  db.audit_logs.push({ id: uuidv4(), company_id: req.user.company_id, event_type: 'DEPOT_RECEIPT', actor_user_id: req.user.user_id, actor_role: req.user.role, resource_type: 'depot_stock', resource_id: stock.id, ip_address: req.ip, previous_values: null, new_values: { volume_litres, fuel_type }, occurred_at: new Date().toISOString() });
  res.json(stock);
});

// ---- STATIONS ----
router.get('/stations', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  let stations = db.fuel_stations.filter(s => s.company_id === req.user.company_id);
  if (req.user.role === 'manager') stations = stations.filter(s => s.manager_id === req.user.user_id);
  const result = stations.map(s => ({
    ...s, stock: db.station_stock.filter(ss => ss.station_id === s.id)
  }));
  res.json({ stations: result });
});

router.post('/stations', authenticateToken, requireRole('admin'), (req, res) => {
  const { name, location, gps_lat, gps_lng, manager_id } = req.body;
  if (!name) return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'name required.' } });
  const station = { id: uuidv4(), company_id: req.user.company_id, name, location: location || '', gps_lat: gps_lat || 0, gps_lng: gps_lng || 0, manager_id: manager_id || null, operational_status: 'active', created_at: new Date().toISOString() };
  db.fuel_stations.push(station);
  for (const ft of ['petrol', 'diesel']) {
    db.station_stock.push({ id: uuidv4(), station_id: station.id, fuel_type: ft, capacity_litres: 30000, current_stock: 0, reorder_threshold: 5000, cumulative_received: 0, cumulative_sold: 0, recorded_losses: 0, updated_at: new Date().toISOString() });
  }
  res.status(201).json(station);
});

router.get('/stations/:id/stock', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  const stock = db.station_stock.filter(s => s.station_id === req.params.id);
  res.json({ stock });
});

// ---- TRANSFERS ----
router.get('/transfers', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  let transfers = db.stock_transfers.filter(t => t.company_id === req.user.company_id);
  res.json({ transfers });
});

router.post('/transfers', authenticateToken, requireRole('admin'), (req, res) => {
  const { source_depot_id, destination_station_id, fuel_type, volume_litres } = req.body;
  if (!source_depot_id || !destination_station_id || !fuel_type || !volume_litres) {
    return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'All transfer fields required.' } });
  }
  const vol = parseFloat(volume_litres);
  const depotStock = db.depot_stock.find(s => s.depot_id === source_depot_id && s.fuel_type === fuel_type);
  if (!depotStock || depotStock.current_stock < vol) {
    return res.status(422).json({ error: { code: 'INSUFFICIENT_STOCK', message: `Transfer volume ${vol}L exceeds available depot stock of ${depotStock?.current_stock || 0}L for ${fuel_type}.`, details: { available: depotStock?.current_stock || 0, requested: vol, fuel_type } } });
  }
  depotStock.current_stock -= vol;
  depotStock.cumulative_dispatched += vol;
  depotStock.updated_at = new Date().toISOString();
  const transfer = { id: uuidv4(), company_id: req.user.company_id, source_depot_id, destination_station_id, fuel_type, volume_litres: vol, status: 'in_transit', initiated_by: req.user.user_id, confirmed_by: null, initiated_at: new Date().toISOString(), confirmed_at: null };
  db.stock_transfers.push(transfer);
  res.status(201).json(transfer);
});

router.post('/transfers/:id/confirm', authenticateToken, requireRole('manager'), (req, res) => {
  const transfer = db.stock_transfers.find(t => t.id === req.params.id);
  if (!transfer) return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Transfer not found.' } });
  if (transfer.status !== 'in_transit') return res.status(422).json({ error: { code: 'INVALID_STATE', message: 'Transfer is not in transit.' } });
  const stationStock = db.station_stock.find(s => s.station_id === transfer.destination_station_id && s.fuel_type === transfer.fuel_type);
  if (stationStock) {
    stationStock.current_stock += transfer.volume_litres;
    stationStock.cumulative_received += transfer.volume_litres;
    stationStock.updated_at = new Date().toISOString();
  }
  transfer.status = 'confirmed';
  transfer.confirmed_by = req.user.user_id;
  transfer.confirmed_at = new Date().toISOString();
  res.json(transfer);
});

// ---- SALES ----
router.get('/sales', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  const { station_id, fuel_type, from, to } = req.query;
  let sales = db.fuel_sales;
  if (station_id) sales = sales.filter(s => s.station_id === station_id);
  if (fuel_type) sales = sales.filter(s => s.fuel_type === fuel_type);
  if (from) sales = sales.filter(s => s.sale_date >= from);
  if (to) sales = sales.filter(s => s.sale_date <= to);
  const totalVolume = sales.reduce((s, r) => s + r.volume_litres, 0);
  const totalRevenue = sales.reduce((s, r) => s + r.total_revenue, 0);
  res.json({ sales, totalVolume: Math.round(totalVolume), totalRevenue: Math.round(totalRevenue * 100) / 100 });
});

router.post('/sales', authenticateToken, requireRole('admin', 'manager'), (req, res) => {
  const { station_id, fuel_type, volume_litres, unit_price, sale_date, pump_attendant_id } = req.body;
  if (!station_id || !fuel_type || !volume_litres || !unit_price || !sale_date) {
    return res.status(400).json({ error: { code: 'MISSING_FIELDS', message: 'All sales fields required.' } });
  }
  const vol = parseFloat(volume_litres);
  const stationStock = db.station_stock.find(s => s.station_id === station_id && s.fuel_type === fuel_type);
  if (!stationStock || stationStock.current_stock < vol) {
    return res.status(422).json({ error: { code: 'INSUFFICIENT_STOCK', message: `Sales volume ${vol}L exceeds station stock of ${stationStock?.current_stock || 0}L for ${fuel_type}.` } });
  }
  stationStock.current_stock -= vol;
  stationStock.cumulative_sold += vol;
  stationStock.updated_at = new Date().toISOString();
  const sale = { id: uuidv4(), station_id, fuel_type, volume_litres: vol, unit_price: parseFloat(unit_price), total_revenue: Math.round(vol * parseFloat(unit_price) * 100) / 100, sale_date, pump_attendant_id: pump_attendant_id || null, recorded_by: req.user.user_id, created_at: new Date().toISOString() };
  db.fuel_sales.push(sale);
  // Check reorder threshold
  if (stationStock.current_stock <= stationStock.reorder_threshold) {
    db.notifications.push({ id: uuidv4(), user_id: req.user.user_id, event_type: 'REORDER_ALERT', channel: 'in_app', payload: { message: `Low stock alert: ${fuel_type} at station ${station_id} is ${stationStock.current_stock}L`, station_id, fuel_type }, status: 'delivered', retry_count: 0, created_at: new Date().toISOString(), delivered_at: new Date().toISOString() });
  }
  res.status(201).json(sale);
});

module.exports = router;
