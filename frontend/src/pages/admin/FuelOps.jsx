import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import api from '../../api/client';

const fuelColors = { petrol: '#e94560', diesel: '#0f3460', gas: '#f59e0b' };

export default function FuelOps() {
  const [depots, setDepots] = useState([]);
  const [stations, setStations] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [transferForm, setTransferForm] = useState({ source_depot_id: '', destination_station_id: '', fuel_type: 'petrol', volume_litres: '' });
  const [receiptForm, setReceiptForm] = useState({ depot_id: '', fuel_type: 'petrol', volume_litres: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = async () => {
    const [d, s, t] = await Promise.all([api.get('/fuel/depots'), api.get('/fuel/stations'), api.get('/fuel/transfers')]);
    setDepots(d.data.depots); setStations(s.data.stations); setTransfers(t.data.transfers);
  };
  useEffect(() => { load(); }, []);

  const createTransfer = async (e) => {
    e.preventDefault(); setMsg({ type: '', text: '' });
    try {
      await api.post('/fuel/transfers', { ...transferForm, volume_litres: parseFloat(transferForm.volume_litres) });
      setMsg({ type: 'success', text: 'Transfer created successfully!' }); load();
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Transfer failed' }); }
  };

  const confirmTransfer = async (id) => {
    try { await api.post(`/fuel/transfers/${id}/confirm`); load(); setMsg({ type: 'success', text: 'Transfer confirmed!' }); }
    catch (err) { setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Confirm failed' }); }
  };

  const recordReceipt = async (e) => {
    e.preventDefault(); setMsg({ type: '', text: '' });
    try {
      await api.post(`/fuel/depots/${receiptForm.depot_id}/receipts`, { fuel_type: receiptForm.fuel_type, volume_litres: parseFloat(receiptForm.volume_litres) });
      setMsg({ type: 'success', text: 'Receipt recorded!' }); load();
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Receipt failed' }); }
  };

  const stockChartData = ['petrol', 'diesel', 'gas'].map(ft => {
    const depotTotal = depots.reduce((a, d) => a + (d.stock?.find(s => s.fuel_type === ft)?.current_stock || 0), 0);
    const stationTotal = stations.reduce((a, s) => a + (s.stock?.find(ss => ss.fuel_type === ft)?.current_stock || 0), 0);
    return { fuel: ft.charAt(0).toUpperCase() + ft.slice(1), Depot: depotTotal, Station: stationTotal };
  });

  const tabs = ['overview', 'depots', 'stations', 'transfers'];

  return (
    <div>
      <h1 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>⛽ Fuel Operations</h1>
      <div style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        {tabs.map(t => (
          <button key={t} onClick={() => setActiveTab(t)} style={{ padding: '8px 20px', background: activeTab === t ? '#0f3460' : 'white', color: activeTab === t ? 'white' : '#64748b', border: '1px solid', borderColor: activeTab === t ? '#0f3460' : '#e2e8f0', borderRadius: 6, cursor: 'pointer', fontWeight: activeTab === t ? 600 : 400, textTransform: 'capitalize' }}>
            {t}
          </button>
        ))}
      </div>

      {msg.text && <div style={{ background: msg.type === 'error' ? '#fee2e2' : '#dcfce7', border: `1px solid ${msg.type === 'error' ? '#fca5a5' : '#86efac'}`, color: msg.type === 'error' ? '#dc2626' : '#166534', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>{msg.text}</div>}

      {activeTab === 'overview' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
          <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
            <h3 style={{ margin: '0 0 16px', color: '#1e293b' }}>Stock by Fuel Type</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stockChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="fuel" />
                <YAxis tickFormatter={v => `${(v/1000).toFixed(0)}K`} />
                <Tooltip formatter={v => [`${v.toLocaleString()} L`]} />
                <Bar dataKey="Depot" fill="#0f3460" />
                <Bar dataKey="Station" fill="#e94560" />
                <Legend />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
            <h3 style={{ margin: '0 0 16px', color: '#1e293b' }}>Record Depot Receipt</h3>
            <form onSubmit={recordReceipt}>
              {[['depot_id', 'Depot', 'select-depot'], ['fuel_type', 'Fuel Type', 'select-fuel'], ['volume_litres', 'Volume (Litres)', 'number']].map(([key, label, type]) => (
                <div key={key} style={{ marginBottom: 12 }}>
                  <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>{label}</label>
                  {type === 'select-depot' ? (
                    <select value={receiptForm[key]} onChange={e => setReceiptForm({ ...receiptForm, [key]: e.target.value })} required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
                      <option value="">Select depot</option>
                      {depots.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                  ) : type === 'select-fuel' ? (
                    <select value={receiptForm[key]} onChange={e => setReceiptForm({ ...receiptForm, [key]: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
                      {['petrol', 'diesel', 'gas'].map(f => <option key={f} value={f}>{f}</option>)}
                    </select>
                  ) : (
                    <input type="number" value={receiptForm[key]} onChange={e => setReceiptForm({ ...receiptForm, [key]: e.target.value })} min="1" required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
                  )}
                </div>
              ))}
              <button type="submit" style={{ width: '100%', padding: '10px', background: '#059669', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}>Record Receipt</button>
            </form>
          </div>
        </div>
      )}

      {activeTab === 'depots' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
          {depots.map(depot => (
            <div key={depot.id} style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <span style={{ fontSize: 24 }}>🏭</span>
                <div><h3 style={{ margin: 0, fontSize: 15, color: '#1e293b' }}>{depot.name}</h3><p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>{depot.location}</p></div>
              </div>
              {(depot.stock || []).map(s => (
                <div key={s.fuel_type} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                    <span style={{ color: fuelColors[s.fuel_type], fontWeight: 600, textTransform: 'capitalize' }}>{s.fuel_type}</span>
                    <span style={{ color: '#64748b' }}>{s.current_stock?.toLocaleString()} / {s.capacity_litres?.toLocaleString()} L</span>
                  </div>
                  <div style={{ height: 6, background: '#e2e8f0', borderRadius: 3 }}>
                    <div style={{ height: '100%', background: fuelColors[s.fuel_type], borderRadius: 3, width: `${Math.min(100, (s.current_stock / s.capacity_litres) * 100)}%` }} />
                  </div>
                  {s.current_stock <= s.reorder_threshold && <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>⚠️ Below reorder threshold</div>}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'stations' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 16 }}>
          {stations.map(station => (
            <div key={station.id} style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span style={{ fontSize: 24 }}>⛽</span>
                <div><h3 style={{ margin: 0, fontSize: 15, color: '#1e293b' }}>{station.name}</h3><p style={{ margin: 0, fontSize: 12, color: '#64748b' }}>{station.location}</p></div>
              </div>
              <div style={{ fontSize: 11, color: '#059669', marginBottom: 12, fontWeight: 600, textTransform: 'uppercase' }}>{station.operational_status}</div>
              {(station.stock || []).map(s => (
                <div key={s.fuel_type} style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 12 }}>
                    <span style={{ color: fuelColors[s.fuel_type], fontWeight: 600, textTransform: 'capitalize' }}>{s.fuel_type}</span>
                    <span style={{ color: '#64748b' }}>{s.current_stock?.toLocaleString()} L</span>
                  </div>
                  <div style={{ height: 6, background: '#e2e8f0', borderRadius: 3 }}>
                    <div style={{ height: '100%', background: fuelColors[s.fuel_type], borderRadius: 3, width: `${Math.min(100, (s.current_stock / s.capacity_litres) * 100)}%` }} />
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {activeTab === 'transfers' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 20 }}>
          <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
            <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>New Transfer</h3>
            <form onSubmit={createTransfer}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Source Depot</label>
                <select value={transferForm.source_depot_id} onChange={e => setTransferForm({ ...transferForm, source_depot_id: e.target.value })} required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
                  <option value="">Select depot</option>
                  {depots.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Destination Station</label>
                <select value={transferForm.destination_station_id} onChange={e => setTransferForm({ ...transferForm, destination_station_id: e.target.value })} required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
                  <option value="">Select station</option>
                  {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Fuel Type</label>
                <select value={transferForm.fuel_type} onChange={e => setTransferForm({ ...transferForm, fuel_type: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
                  {['petrol', 'diesel', 'gas'].map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Volume (Litres)</label>
                <input type="number" value={transferForm.volume_litres} onChange={e => setTransferForm({ ...transferForm, volume_litres: e.target.value })} min="1" required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
              </div>
              <button type="submit" style={{ width: '100%', padding: '10px', background: '#0f3460', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}>Initiate Transfer</button>
            </form>
          </div>
          <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
            <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>Transfer History</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {transfers.map(t => {
                const depot = depots.find(d => d.id === t.source_depot_id);
                const station = stations.find(s => s.id === t.destination_station_id);
                const statusC = { pending: '#94a3b8', in_transit: '#d97706', confirmed: '#059669', cancelled: '#dc2626' };
                return (
                  <div key={t.id} style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ fontWeight: 600, fontSize: 13 }}>{depot?.name || t.source_depot_id} → {station?.name || t.destination_station_id}</span>
                      <span style={{ fontSize: 11, background: (statusC[t.status] || '#666') + '20', color: statusC[t.status] || '#666', padding: '2px 8px', borderRadius: 10, fontWeight: 600, textTransform: 'uppercase' }}>{t.status}</span>
                    </div>
                    <div style={{ fontSize: 12, color: '#64748b' }}>{t.fuel_type} — {t.volume_litres?.toLocaleString()} L | {new Date(t.initiated_at).toLocaleDateString()}</div>
                    {t.status === 'in_transit' && (
                      <div style={{ marginTop: 6, fontSize: 11, color: '#d97706', fontWeight: 600 }}>⏳ Awaiting manager confirmation at destination station</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
