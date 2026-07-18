import { useEffect, useState } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../api/client';
import StatCard from '../../components/StatCard';

export default function ManagerDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/dashboard/manager').then(r => setData(r.data));
  }, []);

  if (!data) return <div style={{ padding: 40, textAlign: 'center' }}>⏳ Loading...</div>;

  const totalRevenue = data.stations.reduce((a, s) => a + s.today_revenue, 0);
  const totalVolume = data.stations.reduce((a, s) => a + s.today_volume, 0);

  return (
    <div>
      <h1 style={{ margin: '0 0 24px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>📊 Manager Dashboard</h1>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard title="My Stations" value={data.stations.length} icon="⛽" color="#d97706" />
        <StatCard title="Today's Revenue" value={`₵${totalRevenue.toLocaleString()}`} icon="💵" color="#059669" />
        <StatCard title="Today's Volume" value={`${totalVolume.toLocaleString()} L`} icon="🔋" color="#0891b2" />
        <StatCard title="Pending Transfers" value={data.pending_transfers.length} icon="🔄" color="#7c3aed" />
        <StatCard title="Pending Leaves" value={data.pending_leaves.length} icon="📅" color="#dc2626" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {data.stations.map(station => (
          <div key={station.id} style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
              <div><h3 style={{ margin: 0, fontSize: 15, color: '#1e293b' }}>⛽ {station.name}</h3><p style={{ margin: '2px 0 0', fontSize: 12, color: '#64748b' }}>{station.location}</p></div>
              <span style={{ fontSize: 11, background: '#dcfce7', color: '#166534', padding: '3px 10px', borderRadius: 20, fontWeight: 600, height: 'fit-content' }}>ACTIVE</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 16 }}>
              <div style={{ background: '#f0fdf4', borderRadius: 6, padding: '8px 12px' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Today Revenue</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#059669' }}>₵{station.today_revenue?.toLocaleString()}</div>
              </div>
              <div style={{ background: '#f0f4ff', borderRadius: 6, padding: '8px 12px' }}>
                <div style={{ fontSize: 11, color: '#64748b' }}>Today Volume</div>
                <div style={{ fontSize: 16, fontWeight: 700, color: '#0f3460' }}>{station.today_volume?.toLocaleString()} L</div>
              </div>
            </div>
            <div style={{ marginBottom: 12 }}>
              {(station.stock || []).map(s => (
                <div key={s.fuel_type} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 2 }}>
                    <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{s.fuel_type}</span>
                    <span style={{ color: '#64748b' }}>{s.current_stock?.toLocaleString()} / {s.capacity_litres?.toLocaleString()} L</span>
                  </div>
                  <div style={{ height: 5, background: '#e2e8f0', borderRadius: 3 }}>
                    <div style={{ height: '100%', background: s.current_stock <= s.reorder_threshold ? '#dc2626' : '#0f3460', borderRadius: 3, width: `${Math.min(100, (s.current_stock / s.capacity_litres) * 100)}%` }} />
                  </div>
                  {s.current_stock <= s.reorder_threshold && <div style={{ fontSize: 10, color: '#dc2626' }}>⚠️ Low stock</div>}
                </div>
              ))}
            </div>
            <div>
              <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 4 }}>7-Day Sales Trend</div>
              <ResponsiveContainer width="100%" height={70}>
                <AreaChart data={station.sales_trend}>
                  <Area type="monotone" dataKey="revenue" stroke="#d97706" fill="#d9740620" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
