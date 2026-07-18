import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function LeaveRequests() {
  const [requests, setRequests] = useState([]);
  const [msg, setMsg] = useState({ type: '', text: '' });

  const load = async () => { const res = await api.get('/attendance/leave/requests'); setRequests(res.data.requests); };
  useEffect(() => { load(); }, []);

  const handleAction = async (id, action) => {
    setMsg({ type: '', text: '' });
    try {
      await api.put(`/attendance/leave/requests/${id}/approve`, { action });
      setMsg({ type: 'success', text: `Leave request ${action}d successfully.` });
      load();
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Action failed' }); }
  };

  const statusColors = { pending: '#d97706', approved: '#059669', rejected: '#dc2626' };

  return (
    <div>
      <h1 style={{ margin: '0 0 24px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>📅 Leave Requests</h1>

      {msg.text && <div style={{ background: msg.type === 'error' ? '#fee2e2' : '#dcfce7', border: `1px solid ${msg.type === 'error' ? '#fca5a5' : '#86efac'}`, color: msg.type === 'error' ? '#dc2626' : '#166534', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>{msg.text}</div>}

      {requests.length === 0 ? (
        <div style={{ background: 'white', borderRadius: 12, padding: 40, textAlign: 'center', color: '#94a3b8', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>📭</div>
          <p>No leave requests found</p>
        </div>
      ) : (
        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {requests.map(req => (
              <div key={req.id} style={{ border: '1px solid #e2e8f0', borderRadius: 10, padding: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <span style={{ fontWeight: 600, fontSize: 14, textTransform: 'capitalize' }}>{req.leave_type} Leave</span>
                    <span style={{ marginLeft: 8, fontSize: 12, color: '#64748b' }}>({req.days_requested} days)</span>
                  </div>
                  <span style={{ fontSize: 11, background: (statusColors[req.status] || '#666') + '20', color: statusColors[req.status] || '#666', padding: '3px 10px', borderRadius: 20, fontWeight: 600, textTransform: 'uppercase' }}>
                    {req.status}
                  </span>
                </div>
                <div style={{ fontSize: 13, color: '#64748b', marginBottom: 4 }}>
                  📅 {req.start_date} → {req.end_date}
                </div>
                {req.reason && <div style={{ fontSize: 13, color: '#64748b', marginBottom: 8 }}>💬 {req.reason}</div>}
                {req.balance_warning && <div style={{ fontSize: 12, color: '#d97706', marginBottom: 8 }}>⚠️ Employee's leave balance may be insufficient</div>}
                {req.status === 'pending' && (
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => handleAction(req.id, 'approve')} style={{ padding: '6px 16px', background: '#059669', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}>✓ Approve</button>
                    <button onClick={() => handleAction(req.id, 'reject')} style={{ padding: '6px 16px', background: '#dc2626', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}>✗ Reject</button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
