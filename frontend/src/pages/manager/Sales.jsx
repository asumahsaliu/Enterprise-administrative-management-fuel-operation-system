import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function Sales() {
  const [sales, setSales] = useState([]);
  const [stations, setStations] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({ station_id: '', fuel_type: 'petrol', volume_litres: '', unit_price: '14.50', sale_date: new Date().toISOString().split('T')[0], pump_attendant_id: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [totals, setTotals] = useState({});

  const load = async (sid) => {
    const res = await api.get('/fuel/sales', { params: sid ? { station_id: sid } : {} });
    setSales(res.data.sales || []);
    setTotals({ volume: res.data.totalVolume, revenue: res.data.totalRevenue });
  };

  useEffect(() => {
    api.get('/fuel/stations').then(r => { setStations(r.data.stations); if (r.data.stations[0]) { setForm(f => ({ ...f, station_id: r.data.stations[0].id })); load(r.data.stations[0].id); } });
    api.get('/employees').then(r => setEmployees(r.data.employees));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault(); setMsg({ type: '', text: '' });
    try {
      await api.post('/fuel/sales', form);
      setMsg({ type: 'success', text: 'Sales entry recorded!' });
      load(form.station_id);
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Failed to record sale' }); }
  };

  return (
    <div>
      <h1 style={{ margin: '0 0 24px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>💵 Fuel Sales Management</h1>

      {msg.text && <div style={{ background: msg.type === 'error' ? '#fee2e2' : '#dcfce7', border: `1px solid ${msg.type === 'error' ? '#fca5a5' : '#86efac'}`, color: msg.type === 'error' ? '#dc2626' : '#166534', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>{msg.text}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 20 }}>
        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>Record Sales Entry</h3>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Station</label>
              <select value={form.station_id} onChange={e => { setForm({ ...form, station_id: e.target.value }); load(e.target.value); }} required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
                <option value="">Select station</option>
                {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Fuel Type</label>
              <select value={form.fuel_type} onChange={e => setForm({ ...form, fuel_type: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
                {['petrol', 'diesel', 'gas'].map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Volume (Litres)</label>
              <input type="number" value={form.volume_litres} onChange={e => setForm({ ...form, volume_litres: e.target.value })} min="1" required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Unit Price (₵)</label>
              <input type="number" value={form.unit_price} onChange={e => setForm({ ...form, unit_price: e.target.value })} step="0.01" required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Sale Date</label>
              <input type="date" value={form.sale_date} onChange={e => setForm({ ...form, sale_date: e.target.value })} required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
            </div>
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Pump Attendant</label>
              <select value={form.pump_attendant_id} onChange={e => setForm({ ...form, pump_attendant_id: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
                <option value="">Select attendant</option>
                {employees.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
              </select>
            </div>
            {form.volume_litres && form.unit_price && (
              <div style={{ padding: 10, background: '#f0fdf4', borderRadius: 6, marginBottom: 12, fontSize: 13 }}>
                Revenue: <strong style={{ color: '#059669' }}>₵{(parseFloat(form.volume_litres) * parseFloat(form.unit_price)).toLocaleString()}</strong>
              </div>
            )}
            <button type="submit" style={{ width: '100%', padding: '10px', background: '#d97706', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}>Record Sale</button>
          </form>
        </div>

        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
            <h3 style={{ margin: 0, color: '#1e293b', fontSize: 15 }}>Sales History</h3>
            <div style={{ display: 'flex', gap: 16, fontSize: 13 }}>
              <span>Total: <strong>₵{totals.revenue?.toLocaleString()}</strong></span>
              <span>Vol: <strong>{totals.volume?.toLocaleString()} L</strong></span>
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                  {['Date', 'Fuel', 'Volume', 'Price', 'Revenue'].map(h => (
                    <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: '#64748b', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sales.slice().reverse().map(s => (
                  <tr key={s.id} style={{ borderBottom: '1px solid #f8fafc' }}>
                    <td style={{ padding: '8px 10px' }}>{s.sale_date}</td>
                    <td style={{ padding: '8px 10px', textTransform: 'capitalize', fontWeight: 500 }}>{s.fuel_type}</td>
                    <td style={{ padding: '8px 10px' }}>{s.volume_litres?.toLocaleString()} L</td>
                    <td style={{ padding: '8px 10px' }}>₵{s.unit_price}</td>
                    <td style={{ padding: '8px 10px', fontWeight: 600, color: '#059669' }}>₵{s.total_revenue?.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
