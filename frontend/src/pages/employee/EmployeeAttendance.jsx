import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

export default function EmployeeAttendance() {
  const { user } = useAuth();
  const [records, setRecords] = useState([]);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [clockedIn, setClockedIn] = useState(false);

  const load = async () => {
    if (!user?.employee_id) return;
    const res = await api.get(`/attendance/${user.employee_id}`);
    setRecords(res.data.records);
    const openRecord = res.data.records.find(r => !r.clock_out);
    setClockedIn(!!openRecord);
  };
  useEffect(() => { load(); }, [user]);

  const clockIn = async () => {
    setMsg({ type: '', text: '' });
    try {
      await api.post('/attendance/clock-in', { source: 'web' });
      setMsg({ type: 'success', text: 'Clocked in successfully!' });
      setClockedIn(true); load();
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Clock-in failed' }); }
  };

  const clockOut = async () => {
    setMsg({ type: '', text: '' });
    try {
      await api.post('/attendance/clock-out');
      setMsg({ type: 'success', text: 'Clocked out successfully!' });
      setClockedIn(false); load();
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Clock-out failed' }); }
  };

  const totalMinutes = records.filter(r => r.worked_minutes).reduce((a, r) => a + r.worked_minutes, 0);
  const totalOvertime = records.filter(r => r.overtime_minutes).reduce((a, r) => a + r.overtime_minutes, 0);

  return (
    <div>
      <h1 style={{ margin: '0 0 24px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>⏰ Attendance</h1>

      {msg.text && <div style={{ background: msg.type === 'error' ? '#fee2e2' : '#dcfce7', border: `1px solid ${msg.type === 'error' ? '#fca5a5' : '#86efac'}`, color: msg.type === 'error' ? '#dc2626' : '#166534', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>{msg.text}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: 20 }}>
        <div style={{ background: 'white', borderRadius: 12, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', textAlign: 'center' }}>
          <div style={{ fontSize: 14, color: '#64748b', marginBottom: 8 }}>Current Status</div>
          <div style={{ fontSize: 48, marginBottom: 8 }}>{clockedIn ? '🟢' : '🔴'}</div>
          <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 20, color: clockedIn ? '#059669' : '#dc2626' }}>
            {clockedIn ? 'Clocked In' : 'Clocked Out'}
          </div>
          <div style={{ fontSize: 12, color: '#94a3b8', marginBottom: 16 }}>{new Date().toLocaleString()}</div>
          {!clockedIn ? (
            <button onClick={clockIn} style={{ width: '100%', padding: '12px', background: '#059669', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 15 }}>
              ▶ Clock In
            </button>
          ) : (
            <button onClick={clockOut} style={{ width: '100%', padding: '12px', background: '#dc2626', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 700, fontSize: 15 }}>
              ⬛ Clock Out
            </button>
          )}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <div style={{ flex: 1, background: '#f0fdf4', borderRadius: 6, padding: '8px 4px', textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#059669' }}>{Math.floor(totalMinutes / 60)}h</div>
              <div style={{ fontSize: 10, color: '#64748b' }}>Total</div>
            </div>
            <div style={{ flex: 1, background: '#fef9ee', borderRadius: 6, padding: '8px 4px', textAlign: 'center' }}>
              <div style={{ fontSize: 16, fontWeight: 700, color: '#d97706' }}>{Math.floor(totalOvertime / 60)}h</div>
              <div style={{ fontSize: 10, color: '#64748b' }}>Overtime</div>
            </div>
          </div>
        </div>

        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>Attendance Records</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                {['Date', 'Clock In', 'Clock Out', 'Hours', 'Overtime'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {records.slice().reverse().map(r => (
                <tr key={r.id} style={{ borderBottom: '1px solid #f8fafc' }}>
                  <td style={{ padding: '8px 12px' }}>{new Date(r.clock_in).toLocaleDateString()}</td>
                  <td style={{ padding: '8px 12px', color: '#059669' }}>{new Date(r.clock_in).toLocaleTimeString()}</td>
                  <td style={{ padding: '8px 12px', color: r.clock_out ? '#dc2626' : '#94a3b8' }}>{r.clock_out ? new Date(r.clock_out).toLocaleTimeString() : 'In progress...'}</td>
                  <td style={{ padding: '8px 12px', fontWeight: 600 }}>{r.worked_minutes ? `${Math.floor(r.worked_minutes / 60)}h ${r.worked_minutes % 60}m` : '-'}</td>
                  <td style={{ padding: '8px 12px', color: r.overtime_minutes > 0 ? '#d97706' : '#94a3b8' }}>
                    {r.overtime_minutes > 0 ? `${Math.floor(r.overtime_minutes / 60)}h ${r.overtime_minutes % 60}m` : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
