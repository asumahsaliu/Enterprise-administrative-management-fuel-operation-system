import { useEffect, useState } from 'react';
import api from '../../api/client';

const eventColors = { LOGIN: '#059669', LOGOUT: '#94a3b8', LOGIN_FAILED: '#dc2626', ACCESS_DENIED: '#dc2626', EMPLOYEE_CREATED: '#0891b2', EMPLOYEE_UPDATED: '#d97706', PAYROLL_APPROVED: '#059669', PAYROLL_REJECTED: '#dc2626', DEPOT_RECEIPT: '#7c3aed', ASSET_CREATED: '#0f3460' };

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({ event_type: '', limit: 50 });

  const load = async () => {
    const res = await api.get('/reports/audit-logs', { params: filters });
    setLogs(res.data.logs);
  };

  useEffect(() => { load(); }, [filters]);

  const eventTypes = [...new Set(logs.map(l => l.event_type))];

  return (
    <div>
      <h1 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>🔍 Audit Logs</h1>
      <p style={{ margin: '0 0 24px', color: '#64748b', fontSize: 14 }}>Immutable record of all system activities</p>

      <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
          <select value={filters.event_type} onChange={e => setFilters({ ...filters, event_type: e.target.value })}
            style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
            <option value="">All Events</option>
            {eventTypes.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={filters.limit} onChange={e => setFilters({ ...filters, limit: parseInt(e.target.value) })}
            style={{ padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
            {[20, 50, 100].map(n => <option key={n} value={n}>Last {n}</option>)}
          </select>
          <span style={{ marginLeft: 'auto', fontSize: 13, color: '#64748b', display: 'flex', alignItems: 'center' }}>{logs.length} entries</span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                {['Event Type', 'Actor', 'Role', 'Resource', 'IP', 'Timestamp'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id} style={{ borderBottom: '1px solid #f8fafc' }}>
                  <td style={{ padding: '8px 12px' }}>
                    <span style={{ background: (eventColors[log.event_type] || '#64748b') + '20', color: eventColors[log.event_type] || '#64748b', padding: '2px 8px', borderRadius: 10, fontWeight: 600, fontSize: 11 }}>
                      {log.event_type}
                    </span>
                  </td>
                  <td style={{ padding: '8px 12px', fontFamily: 'monospace', fontSize: 10, color: '#64748b' }}>{log.actor_user_id?.slice(0, 12)}...</td>
                  <td style={{ padding: '8px 12px', textTransform: 'capitalize', color: '#64748b' }}>{log.actor_role}</td>
                  <td style={{ padding: '8px 12px', color: '#94a3b8' }}>{log.resource_type}</td>
                  <td style={{ padding: '8px 12px', fontFamily: 'monospace', fontSize: 10, color: '#94a3b8' }}>{log.ip_address}</td>
                  <td style={{ padding: '8px 12px', color: '#94a3b8' }}>{new Date(log.occurred_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
