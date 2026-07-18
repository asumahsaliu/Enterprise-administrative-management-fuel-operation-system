import { useEffect, useState } from 'react';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import api from '../../api/client';
import StatCard from '../../components/StatCard';

const COLORS = ['#0f3460', '#e94560', '#16213e', '#533483', '#05c46b', '#ffd32a'];

export default function AdminDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = () => api.get('/dashboard/admin').then(r => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
    fetch();
    const interval = setInterval(fetch, 60000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}><div style={{ fontSize: 32 }}>⏳ Loading dashboard...</div></div>;
  if (!data) return <div style={{ color: '#dc2626', padding: 20 }}>Failed to load dashboard. Is the backend running?</div>;

  const deptData = Object.entries(data.employees.by_department || {}).map(([name, value]) => ({ name, value }));
  const totalFuelDepot = Object.values(data.fuel.depot_stock || {}).reduce((a, b) => a + b, 0);
  const totalFuelStation = Object.values(data.fuel.station_stock || {}).reduce((a, b) => a + b, 0);
  const totalRevenue = (data.fuel.sales_trend || []).reduce((a, b) => a + b.revenue, 0);

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#1e293b' }}>Admin Dashboard</h1>
        <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>PetroCore Enterprises Ltd — real-time overview</p>
      </div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard title="Total Employees" value={data.employees.total} subtitle={`${data.employees.active} active`} icon="👥" color="#0f3460" />
        <StatCard title="Monthly Payroll" value={`₵${(data.payroll.last_run?.total_net || 0).toLocaleString()}`} subtitle="Last paid run" icon="💰" color="#059669" />
        <StatCard title="Depot Stock" value={`${(totalFuelDepot / 1000).toFixed(0)}K L`} subtitle="Total across depots" icon="🏭" color="#d97706" />
        <StatCard title="Station Stock" value={`${(totalFuelStation / 1000).toFixed(0)}K L`} subtitle="Total across stations" icon="⛽" color="#7c3aed" />
        <StatCard title="30-Day Revenue" value={`₵${(totalRevenue / 1000000).toFixed(2)}M`} subtitle="Fuel sales" icon="📈" color="#dc2626" />
        <StatCard title="Pending Approvals" value={data.payroll.pending_approvals || 0} subtitle="Payroll runs" icon="⏳" color="#0891b2" />
      </div>

      {/* Charts row 1 */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 16 }}>
        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 16 }}>📊 30-Day Fuel Sales Revenue</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data.fuel.sales_trend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={d => d.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `₵${(v / 1000).toFixed(0)}K`} />
              <Tooltip formatter={v => [`₵${v.toLocaleString()}`, 'Revenue']} />
              <Area type="monotone" dataKey="revenue" stroke="#0f3460" fill="#0f346020" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 16 }}>👥 Staff by Department</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={deptData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label={({ name, value }) => `${name}: ${value}`} labelLine={false}>
                {deptData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Charts row 2 */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 16 }}>
        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 16 }}>⛽ Fuel Stock by Type</h3>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={[
              { type: 'Petrol', depot: data.fuel.depot_stock?.petrol || 0, station: data.fuel.station_stock?.petrol || 0 },
              { type: 'Diesel', depot: data.fuel.depot_stock?.diesel || 0, station: data.fuel.station_stock?.diesel || 0 },
              { type: 'Gas', depot: data.fuel.depot_stock?.gas || 0, station: data.fuel.station_stock?.gas || 0 },
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="type" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 10 }} tickFormatter={v => `${(v / 1000).toFixed(0)}K`} />
              <Tooltip formatter={v => [`${v.toLocaleString()} L`]} />
              <Bar dataKey="depot" fill="#0f3460" name="Depot" />
              <Bar dataKey="station" fill="#e94560" name="Station" />
              <Legend />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 16 }}>🚨 Low Stock Alerts</h3>
          {data.fuel.low_stock_alerts?.length === 0 ? (
            <div style={{ color: '#059669', textAlign: 'center', padding: 20 }}>✅ All stock levels are healthy</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(data.fuel.low_stock_alerts || []).map((alert, i) => (
                <div key={i} style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontWeight: 600, color: '#dc2626', fontSize: 13 }}>{alert.type.toUpperCase()} — {alert.fuel_type}</span>
                    <div style={{ fontSize: 12, color: '#6b7280' }}>Current: {alert.current_stock.toLocaleString()} L | Threshold: {alert.threshold.toLocaleString()} L</div>
                  </div>
                  <span style={{ fontSize: 20 }}>⚠️</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent activity */}
      <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 16 }}>🔍 Recent Activity</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #f1f5f9' }}>
              {['Event', 'Actor Role', 'Resource', 'Time'].map(h => (
                <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(data.recent_alerts || []).map((log, i) => (
              <tr key={i} style={{ borderBottom: '1px solid #f8fafc' }}>
                <td style={{ padding: '8px 12px', fontWeight: 500 }}>{log.event_type}</td>
                <td style={{ padding: '8px 12px', color: '#64748b' }}>{log.actor_role}</td>
                <td style={{ padding: '8px 12px', color: '#64748b' }}>{log.resource_type}</td>
                <td style={{ padding: '8px 12px', color: '#94a3b8', fontSize: 12 }}>{new Date(log.occurred_at).toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
