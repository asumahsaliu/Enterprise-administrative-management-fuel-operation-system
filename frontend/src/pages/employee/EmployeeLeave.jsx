import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

export default function EmployeeLeave() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [balances, setBalances] = useState([]);
  const [form, setForm] = useState({ leave_type: 'annual', start_date: '', end_date: '', reason: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = async () => {
    if (!user?.employee_id) return;
    const [req, bal] = await Promise.all([
      api.get('/attendance/leave/requests'),
      api.get(`/attendance/leave/balance/${user.employee_id}`)
    ]);
    setRequests(req.data.requests);
    setBalances(bal.data.balances);
  };
  useEffect(() => { load(); }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault(); setMsg({ type: '', text: '' });
    const start = new Date(form.start_date), end = new Date(form.end_date);
    if (end < start) { setMsg({ type: 'error', text: 'End date must be after start date.' }); return; }
    const days = Math.ceil((end - start) / 86400000) + 1;
    const balance = balances.find(b => b.leave_type === form.leave_type);
    if (balance && balance.balance_days < days) {
      if (!window.confirm(`Warning: You only have ${balance.balance_days} ${form.leave_type} leave days but are requesting ${days}. Submit anyway?`)) return;
    }
    try {
      await api.post('/attendance/leave/requests', form);
      setMsg({ type: 'success', text: 'Leave request submitted successfully!' });
      setForm({ leave_type: 'annual', start_date: '', end_date: '', reason: '' });
      load();
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Failed to submit request' }); }
  };

  const statusColors = { pending: '#d97706', approved: '#059669', rejected: '#dc2626' };

  return (
    <div>
      <h1 style={{ margin: '0 0 24px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>📅 Leave Management</h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
        {balances.map(b => (
          <div key={b.leave_type} style={{ background: 'white', borderRadius: 10, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', textAlign: 'center' }}>
            <div style={{ fontSize: 28, fontWeight: 700, color: b.balance_days < 5 ? '#dc2626' : '#059669' }}>{b.balance_days}</div>
            <div style={{ fontSize: 12, color: '#64748b', textTransform: 'capitalize' }}>{b.leave_type} days</div>
          </div>
        ))}
      </div>

      {msg.text && <div style={{ background: msg.type === 'error' ? '#fee2e2' : '#dcfce7', border: `1px solid ${msg.type === 'error' ? '#fca5a5' : '#86efac'}`, color: msg.type === 'error' ? '#dc2626' : '#166534', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>{msg.text}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>Submit Leave Request</h3>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Leave Type</label>
              <select value={form.leave_type} onChange={e => setForm({ ...form, leave_type: e.target.value })} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
                <option value="annual">Annual Leave</option>
                <option value="sick">Sick Leave</option>
                <option value="unpaid">Unpaid Leave</option>
              </select>
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Start Date</label>
              <input type="date" value={form.start_date} onChange={e => setForm({ ...form, start_date: e.target.value })} required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
            </div>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>End Date</label>
              <input type="date" value={form.end_date} onChange={e => setForm({ ...form, end_date: e.target.value })} required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
            </div>
            {form.start_date && form.end_date && new Date(form.end_date) >= new Date(form.start_date) && (
              <div style={{ fontSize: 12, color: '#64748b', marginBottom: 8 }}>
                Duration: {Math.ceil((new Date(form.end_date) - new Date(form.start_date)) / 86400000) + 1} days
              </div>
            )}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Reason</label>
              <textarea value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} rows={3} style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box', resize: 'vertical' }} />
            </div>
            <button type="submit" style={{ width: '100%', padding: '10px', background: '#0f3460', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}>Submit Request</button>
          </form>
        </div>

        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>My Leave History</h3>
          {requests.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#94a3b8', padding: 20 }}>No leave requests yet</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {requests.map(req => (
                <div key={req.id} style={{ border: '1px solid #e2e8f0', borderRadius: 8, padding: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, textTransform: 'capitalize', fontSize: 13 }}>{req.leave_type} Leave ({req.days_requested}d)</span>
                    <span style={{ fontSize: 11, background: (statusColors[req.status] || '#666') + '20', color: statusColors[req.status] || '#666', padding: '2px 8px', borderRadius: 10, fontWeight: 600, textTransform: 'uppercase' }}>{req.status}</span>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>{req.start_date} → {req.end_date}</div>
                  {req.reason && <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>{req.reason}</div>}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
