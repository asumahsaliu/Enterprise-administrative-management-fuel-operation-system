import { useEffect, useState } from 'react';
import api from '../../api/client';

const statusColor = {
  in_transit: '#d97706',
  confirmed: '#059669',
  cancelled: '#dc2626',
};

const statusIcon = {
  in_transit: '🚚',
  confirmed: '✅',
  cancelled: '❌',
};

export default function Transfers() {
  const [transfers, setTransfers] = useState([]);
  const [stations, setStations] = useState([]);
  const [depots, setDepots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirming, setConfirming] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [filter, setFilter] = useState('in_transit'); // 'all' | 'in_transit' | 'confirmed'

  const load = async () => {
    setLoading(true);
    try {
      const [tRes, sRes, dRes] = await Promise.all([
        api.get('/fuel/transfers'),
        api.get('/fuel/stations'),
        api.get('/fuel/depots'),
      ]);
      setTransfers(tRes.data.transfers || []);
      setStations(sRes.data.stations || []);
      setDepots(dRes.data.depots || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const confirmTransfer = async (id) => {
    setConfirming(id);
    setMsg({ type: '', text: '' });
    try {
      await api.post(`/fuel/transfers/${id}/confirm`);
      setMsg({ type: 'success', text: '✅ Transfer confirmed. Stock has been updated at your station.' });
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Failed to confirm transfer' });
    } finally {
      setConfirming(null);
    }
  };

  const stationName = (id) => stations.find(s => s.id === id)?.name || id;
  const depotName = (id) => depots.find(d => d.id === id)?.name || id;
  const stationLocation = (id) => stations.find(s => s.id === id)?.location || '';

  const filtered = filter === 'all' ? transfers : transfers.filter(t => t.status === filter);
  const inTransitCount = transfers.filter(t => t.status === 'in_transit').length;

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>⏳ Loading transfers...</div>;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: '0 0 4px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>🔄 Fuel Transfers</h1>
        <p style={{ margin: 0, color: '#64748b', fontSize: 14 }}>
          Confirm fuel deliveries when they arrive at your station. Only you can acknowledge receipt.
        </p>
      </div>

      {/* Summary strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Awaiting Confirmation', value: inTransitCount, color: '#d97706', bg: '#fffbeb', icon: '🚚' },
          { label: 'Confirmed', value: transfers.filter(t => t.status === 'confirmed').length, color: '#059669', bg: '#f0fdf4', icon: '✅' },
          { label: 'Total Transfers', value: transfers.length, color: '#0f3460', bg: '#f0f4ff', icon: '📋' },
        ].map(c => (
          <div key={c.label} style={{ background: c.bg, borderRadius: 10, padding: '14px 16px', border: `1px solid ${c.color}20` }}>
            <div style={{ fontSize: 22, marginBottom: 4 }}>{c.icon}</div>
            <div style={{ fontSize: 24, fontWeight: 700, color: c.color }}>{c.value}</div>
            <div style={{ fontSize: 12, color: '#64748b' }}>{c.label}</div>
          </div>
        ))}
      </div>

      {msg.text && (
        <div style={{
          background: msg.type === 'error' ? '#fee2e2' : '#dcfce7',
          border: `1px solid ${msg.type === 'error' ? '#fca5a5' : '#86efac'}`,
          color: msg.type === 'error' ? '#dc2626' : '#166534',
          padding: '12px 16px', borderRadius: 8, marginBottom: 16, fontSize: 14
        }}>
          {msg.text}
        </div>
      )}

      {inTransitCount > 0 && filter !== 'confirmed' && (
        <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '12px 16px', marginBottom: 16, fontSize: 13, color: '#92400e' }}>
          💡 <strong>{inTransitCount} transfer{inTransitCount > 1 ? 's' : ''}</strong> awaiting your confirmation. Click <strong>"Confirm Receipt"</strong> once the fuel arrives at your station to update stock levels.
        </div>
      )}

      {/* Filter tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {[['in_transit', '🚚 In Transit', inTransitCount], ['confirmed', '✅ Confirmed', transfers.filter(t => t.status === 'confirmed').length], ['all', '📋 All', transfers.length]].map(([key, label, count]) => (
          <button key={key} onClick={() => setFilter(key)}
            style={{
              padding: '7px 16px', borderRadius: 6, border: '1px solid',
              borderColor: filter === key ? '#0f3460' : '#e2e8f0',
              background: filter === key ? '#0f3460' : 'white',
              color: filter === key ? 'white' : '#64748b',
              cursor: 'pointer', fontWeight: filter === key ? 600 : 400, fontSize: 13
            }}>
            {label} <span style={{ marginLeft: 4, background: filter === key ? 'rgba(255,255,255,0.25)' : '#f1f5f9', borderRadius: 10, padding: '1px 7px', fontSize: 11 }}>{count}</span>
          </button>
        ))}
      </div>

      {/* Transfer cards */}
      {filtered.length === 0 ? (
        <div style={{ background: 'white', borderRadius: 12, padding: 48, textAlign: 'center', color: '#94a3b8', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🔄</div>
          <p style={{ margin: 0 }}>No {filter === 'all' ? '' : filter.replace('_', ' ')} transfers found</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {filtered.slice().reverse().map(t => {
            const isInTransit = t.status === 'in_transit';
            const isConfirming = confirming === t.id;
            return (
              <div key={t.id} style={{
                background: 'white', borderRadius: 12, padding: 20,
                boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                border: `1px solid ${isInTransit ? '#fde68a' : '#e2e8f0'}`,
                borderLeft: `4px solid ${statusColor[t.status] || '#94a3b8'}`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
                  {/* Left: transfer info */}
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <span style={{ fontSize: 18 }}>{statusIcon[t.status] || '📦'}</span>
                      <span style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>
                        {depotName(t.source_depot_id)}
                      </span>
                      <span style={{ color: '#94a3b8', fontSize: 16 }}>→</span>
                      <span style={{ fontWeight: 700, fontSize: 15, color: '#1e293b' }}>
                        {stationName(t.destination_station_id)}
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 13, color: '#64748b', marginBottom: 8 }}>
                      <span>⛽ <strong style={{ color: '#1e293b', textTransform: 'capitalize' }}>{t.fuel_type}</strong></span>
                      <span>📦 <strong style={{ color: '#1e293b' }}>{t.volume_litres?.toLocaleString()} L</strong></span>
                      <span>📍 {stationLocation(t.destination_station_id)}</span>
                    </div>

                    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, color: '#94a3b8' }}>
                      <span>Dispatched: {new Date(t.initiated_at).toLocaleString()}</span>
                      {t.confirmed_at && <span>Confirmed: {new Date(t.confirmed_at).toLocaleString()}</span>}
                    </div>
                  </div>

                  {/* Right: status + action */}
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10, flexShrink: 0 }}>
                    <span style={{
                      fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 10,
                      background: (statusColor[t.status] || '#94a3b8') + '20',
                      color: statusColor[t.status] || '#94a3b8',
                      textTransform: 'uppercase', letterSpacing: '0.5px'
                    }}>
                      {t.status.replace('_', ' ')}
                    </span>

                    {isInTransit && (
                      <button
                        onClick={() => confirmTransfer(t.id)}
                        disabled={isConfirming}
                        style={{
                          padding: '8px 20px', background: isConfirming ? '#9ca3af' : '#059669',
                          color: 'white', border: 'none', borderRadius: 8,
                          cursor: isConfirming ? 'not-allowed' : 'pointer',
                          fontWeight: 700, fontSize: 13,
                          boxShadow: isConfirming ? 'none' : '0 2px 8px rgba(5,150,105,0.3)'
                        }}>
                        {isConfirming ? '⏳ Confirming...' : '✅ Confirm Receipt'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
