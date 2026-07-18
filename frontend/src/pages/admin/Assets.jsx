import { useEffect, useState } from 'react';
import api from '../../api/client';

const assetIcons = { vehicle: '🚗', fuel_truck: '🚛', equipment: '⚙️', office_asset: '🖥️' };
const statusColors = { active: '#059669', maintenance: '#d97706', retired: '#dc2626' };

export default function Assets() {
  const [assets, setAssets] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ asset_type: 'vehicle', description: '', serial_number: '', assigned_to_department: '' });
  const [filter, setFilter] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = async () => {
    const res = await api.get('/assets', { params: filter ? { type: filter } : {} });
    setAssets(res.data.assets);
  };
  useEffect(() => { load(); }, [filter]);

  const handleCreate = async (e) => {
    e.preventDefault(); setMsg({ type: '', text: '' });
    try {
      await api.post('/assets', form);
      setMsg({ type: 'success', text: 'Asset registered successfully!' });
      setShowForm(false);
      setForm({ asset_type: 'vehicle', description: '', serial_number: '', assigned_to_department: '' });
      load();
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Failed to create asset' }); }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>🚛 Asset Management</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>{assets.length} registered assets</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{ padding: '10px 20px', background: '#0f3460', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>
          {showForm ? '✕ Cancel' : '+ Register Asset'}
        </button>
      </div>

      {msg.text && <div style={{ background: msg.type === 'error' ? '#fee2e2' : '#dcfce7', border: `1px solid ${msg.type === 'error' ? '#fca5a5' : '#86efac'}`, color: msg.type === 'error' ? '#dc2626' : '#166534', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>{msg.text}</div>}

      {showForm && (
        <div style={{ background: 'white', borderRadius: 12, padding: 24, marginBottom: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b' }}>Register New Asset</h3>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Asset Type</label>
                <select value={form.asset_type} onChange={e => setForm({ ...form, asset_type: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
                  {['vehicle', 'fuel_truck', 'equipment', 'office_asset'].map(t => <option key={t} value={t}>{t.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Serial Number</label>
                <input type="text" value={form.serial_number} onChange={e => setForm({ ...form, serial_number: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Description *</label>
                <input type="text" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Department</label>
                <input type="text" value={form.assigned_to_department} onChange={e => setForm({ ...form, assigned_to_department: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
              </div>
            </div>
            <div style={{ marginTop: 16 }}>
              <button type="submit" style={{ padding: '10px 24px', background: '#059669', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}>Register Asset</button>
            </div>
          </form>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {['', 'vehicle', 'fuel_truck', 'equipment', 'office_asset'].map(t => (
          <button key={t} onClick={() => setFilter(t)} style={{ padding: '7px 16px', background: filter === t ? '#0f3460' : 'white', color: filter === t ? 'white' : '#64748b', border: '1px solid', borderColor: filter === t ? '#0f3460' : '#e2e8f0', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}>
            {t === '' ? 'All' : t.replace('_', ' ')}
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
        {assets.map(asset => (
          <div key={asset.id} style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
              <span style={{ fontSize: 32 }}>{assetIcons[asset.asset_type] || '📦'}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14, color: '#1e293b' }}>{asset.asset_code}</div>
                <div style={{ fontSize: 12, color: '#64748b', textTransform: 'capitalize' }}>{asset.asset_type?.replace('_', ' ')}</div>
              </div>
            </div>
            <div style={{ fontSize: 13, marginBottom: 6 }}>{asset.description}</div>
            {asset.serial_number && <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 4 }}>S/N: {asset.serial_number}</div>}
            {asset.assigned_to_department && <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>Dept: {asset.assigned_to_department}</div>}
            <span style={{ fontSize: 11, background: (statusColors[asset.status] || '#666') + '20', color: statusColors[asset.status] || '#666', padding: '2px 8px', borderRadius: 10, fontWeight: 600, textTransform: 'uppercase' }}>
              {asset.status}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
