import { useEffect, useState } from 'react';
import api from '../../api/client';

const statusColor = {
  draft: '#94a3b8', pending_approval: '#d97706',
  approved: '#059669', rejected: '#dc2626', paid: '#0f3460'
};

export default function Payroll() {
  const [runs, setRuns] = useState([]);
  const [selected, setSelected] = useState(null);
  const [entries, setEntries] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState({ period_start: '', period_end: '' });
  const [excluded, setExcluded] = useState(new Set());
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState(null); // entryId being toggled

  const load = async () => {
    const res = await api.get('/payroll/runs');
    setRuns(res.data.runs);
  };

  useEffect(() => {
    load();
    api.get('/employees').then(r => setEmployees(r.data.employees || []));
  }, []);

  const viewRun = async (run) => {
    setSelected(run);
    const res = await api.get(`/payroll/run/${run.id}`);
    setEntries(res.data.entries);
  };

  const refreshRun = async (id) => {
    const res = await api.get(`/payroll/run/${id}`);
    setSelected(res.data.run);
    setEntries(res.data.entries);
    // also refresh list totals
    load();
  };

  const toggleExclude = (empId) => {
    setExcluded(prev => {
      const next = new Set(prev);
      next.has(empId) ? next.delete(empId) : next.add(empId);
      return next;
    });
  };

  const startRun = async (e) => {
    e.preventDefault(); setError('');
    try {
      const res = await api.post('/payroll/run', {
        ...form,
        excluded_employee_ids: [...excluded]
      });
      setExcluded(new Set());
      setForm({ period_start: '', period_end: '' });
      await load();
      // auto-select the new run
      setSelected(res.data.run);
      setEntries(res.data.entries);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to start payroll run');
    }
  };

  const action = async (id, act) => {
    if (act === 'submit') await api.post(`/payroll/run/${id}/submit`);
    else if (act === 'approve') await api.post(`/payroll/run/${id}/approve`);
    else if (act === 'reject') await api.post(`/payroll/run/${id}/reject`, { reason: 'Rejected by admin' });
    load();
    if (selected?.id === id) await refreshRun(id);
  };

  const toggleEntry = async (entryId) => {
    if (!selected || selected.status !== 'draft') return;
    setToggling(entryId);
    try {
      await api.patch(`/payroll/run/${selected.id}/entry/${entryId}/toggle`);
      await refreshRun(selected.id);
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to update entry');
    } finally {
      setToggling(null);
    }
  };

  const empName = (empId) => employees.find(e => e.id === empId)?.full_name || empId.slice(0, 12) + '...';

  const includedCount = entries.filter(e => !e.excluded).length;
  const excludedCount = entries.filter(e => e.excluded).length;

  return (
    <div>
      <h1 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>💰 Payroll Management</h1>
      <p style={{ margin: '0 0 24px', color: '#64748b', fontSize: 14 }}>Manage payroll runs, approvals, and payslips</p>

      {error && (
        <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#dc2626', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>
          {error}
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 20 }}>
        {/* Left panel */}
        <div>
          {/* New run form */}
          <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', marginBottom: 16 }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, color: '#1e293b' }}>Start New Payroll Run</h3>
            <form onSubmit={startRun}>
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Period Start</label>
                <input type="date" value={form.period_start} onChange={e => setForm({ ...form, period_start: e.target.value })} required
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
              </div>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>Period End</label>
                <input type="date" value={form.period_end} onChange={e => setForm({ ...form, period_end: e.target.value })} required
                  style={{ width: '100%', padding: '8px 12px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
              </div>

              {/* Staff inclusion/exclusion selector */}
              {employees.filter(e => e.employment_status === 'active').length > 0 && (
                <div style={{ marginBottom: 16 }}>
                  <label style={{ display: 'block', marginBottom: 8, fontSize: 12, color: '#64748b', fontWeight: 600 }}>
                    Staff Inclusion ({employees.filter(e => e.employment_status === 'active').length - excluded.size} included
                    {excluded.size > 0 && <span style={{ color: '#dc2626' }}>, {excluded.size} excluded</span>})
                  </label>
                  <div style={{ border: '1px solid #e2e8f0', borderRadius: 8, overflow: 'hidden' }}>
                    {employees.filter(e => e.employment_status === 'active').map((emp, i) => {
                      const isExcluded = excluded.has(emp.id);
                      return (
                        <div key={emp.id}
                          onClick={() => toggleExclude(emp.id)}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px',
                            cursor: 'pointer', borderBottom: i < employees.filter(e => e.employment_status === 'active').length - 1 ? '1px solid #f1f5f9' : 'none',
                            background: isExcluded ? '#fef2f2' : '#f0fdf4',
                            transition: 'background 0.15s'
                          }}>
                          <div style={{
                            width: 18, height: 18, borderRadius: 4, border: `2px solid ${isExcluded ? '#fca5a5' : '#6ee7b7'}`,
                            background: isExcluded ? 'white' : '#059669', flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center'
                          }}>
                            {!isExcluded && <span style={{ color: 'white', fontSize: 11, fontWeight: 700 }}>✓</span>}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: 12, fontWeight: 600, color: isExcluded ? '#9ca3af' : '#1e293b', textDecoration: isExcluded ? 'line-through' : 'none' }}>
                              {emp.full_name}
                            </div>
                            <div style={{ fontSize: 11, color: '#94a3b8' }}>{emp.job_position}</div>
                          </div>
                          <span style={{
                            fontSize: 10, fontWeight: 600, padding: '2px 7px', borderRadius: 10,
                            background: isExcluded ? '#fee2e2' : '#dcfce7',
                            color: isExcluded ? '#dc2626' : '#166534'
                          }}>
                            {isExcluded ? 'EXCLUDED' : 'INCLUDED'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <button type="submit"
                style={{ width: '100%', padding: '10px', background: '#0f3460', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}>
                Calculate Payroll
              </button>
            </form>
          </div>

          {/* Runs list */}
          <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
            <h3 style={{ margin: '0 0 16px', fontSize: 15, color: '#1e293b' }}>Payroll Runs</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {runs.map(run => (
                <div key={run.id} onClick={() => viewRun(run)}
                  style={{ padding: '12px', border: '1px solid', borderColor: selected?.id === run.id ? '#0f3460' : '#e2e8f0', borderRadius: 8, cursor: 'pointer', background: selected?.id === run.id ? '#f0f4ff' : 'white' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ fontSize: 13, fontWeight: 600 }}>{run.period_start} → {run.period_end}</span>
                    <span style={{ fontSize: 11, background: (statusColor[run.status] || '#666') + '20', color: statusColor[run.status] || '#666', padding: '2px 8px', borderRadius: 10, fontWeight: 600, textTransform: 'uppercase' }}>
                      {run.status?.replace('_', ' ')}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: '#64748b' }}>Net: ₵{run.total_net?.toLocaleString()}</div>
                  {run.excluded_employee_ids?.length > 0 && (
                    <div style={{ fontSize: 11, color: '#dc2626', marginTop: 2 }}>
                      ⚠ {run.excluded_employee_ids.length} staff excluded
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right panel — run detail */}
        <div>
          {selected ? (
            <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                <div>
                  <h3 style={{ margin: 0, color: '#1e293b' }}>Run: {selected.period_start} → {selected.period_end}</h3>
                  <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 13, color: '#64748b' }}>Gross: <strong>₵{selected.total_gross?.toLocaleString()}</strong></span>
                    <span style={{ fontSize: 13, color: '#064e3b' }}>Net: <strong>₵{selected.total_net?.toLocaleString()}</strong></span>
                    <span style={{ fontSize: 13, color: '#059669' }}>✅ {includedCount} paid</span>
                    {excludedCount > 0 && (
                      <span style={{ fontSize: 13, color: '#dc2626' }}>🚫 {excludedCount} excluded</span>
                    )}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {selected.status === 'draft' && (
                    <button onClick={() => action(selected.id, 'submit')}
                      style={{ padding: '8px 16px', background: '#d97706', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}>
                      Submit
                    </button>
                  )}
                  {selected.status === 'pending_approval' && <>
                    <button onClick={() => action(selected.id, 'approve')}
                      style={{ padding: '8px 16px', background: '#059669', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}>
                      Approve & Pay
                    </button>
                    <button onClick={() => action(selected.id, 'reject')}
                      style={{ padding: '8px 16px', background: '#dc2626', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 500 }}>
                      Reject
                    </button>
                  </>}
                </div>
              </div>

              {selected.status === 'draft' && (
                <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 12, color: '#92400e' }}>
                  💡 This run is still a draft — click the <strong>toggle button</strong> on any row to exclude or re-include that employee before submitting.
                </div>
              )}

              {/* Entries table */}
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12 }}>
                  <thead>
                    <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                      {['Status', 'Employee', 'Basic', 'Gross', 'Tax', 'Pension', 'Net Salary', selected.status === 'draft' ? 'Action' : ''].filter(Boolean).map(h => (
                        <th key={h} style={{ padding: '8px 10px', textAlign: 'left', color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {entries.map(entry => {
                      const isExcluded = entry.excluded;
                      const dimStyle = isExcluded ? { opacity: 0.45, textDecoration: 'line-through' } : {};
                      return (
                        <tr key={entry.id}
                          style={{ borderBottom: '1px solid #f1f5f9', background: isExcluded ? '#fef2f2' : 'white' }}>
                          <td style={{ padding: '8px 10px' }}>
                            <span style={{
                              fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 10,
                              background: isExcluded ? '#fee2e2' : '#dcfce7',
                              color: isExcluded ? '#dc2626' : '#166534'
                            }}>
                              {isExcluded ? 'EXCLUDED' : 'INCLUDED'}
                            </span>
                          </td>
                          <td style={{ padding: '8px 10px', fontWeight: 600, color: '#1e293b', ...dimStyle }}>
                            {empName(entry.employee_id)}
                          </td>
                          <td style={{ padding: '8px 10px', ...dimStyle }}>₵{entry.basic_salary?.toLocaleString()}</td>
                          <td style={{ padding: '8px 10px', ...dimStyle }}>₵{entry.gross_salary?.toLocaleString()}</td>
                          <td style={{ padding: '8px 10px', color: isExcluded ? '#94a3b8' : '#dc2626', ...dimStyle }}>-₵{entry.income_tax?.toLocaleString()}</td>
                          <td style={{ padding: '8px 10px', color: isExcluded ? '#94a3b8' : '#dc2626', ...dimStyle }}>-₵{entry.pension_deduction?.toLocaleString()}</td>
                          <td style={{ padding: '8px 10px', fontWeight: 700, color: isExcluded ? '#94a3b8' : '#059669', ...dimStyle }}>
                            ₵{entry.net_salary?.toLocaleString()}
                          </td>
                          {selected.status === 'draft' && (
                            <td style={{ padding: '8px 10px' }}>
                              <button
                                onClick={() => toggleEntry(entry.id)}
                                disabled={toggling === entry.id}
                                style={{
                                  padding: '4px 12px', fontSize: 11, fontWeight: 600, borderRadius: 6, border: 'none',
                                  cursor: toggling === entry.id ? 'not-allowed' : 'pointer',
                                  background: isExcluded ? '#059669' : '#dc2626',
                                  color: 'white', whiteSpace: 'nowrap',
                                  opacity: toggling === entry.id ? 0.6 : 1
                                }}>
                                {toggling === entry.id ? '...' : isExcluded ? '+ Include' : '− Exclude'}
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div style={{ background: 'white', borderRadius: 12, padding: 40, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', textAlign: 'center', color: '#94a3b8' }}>
              <div style={{ fontSize: 48, marginBottom: 12 }}>💼</div>
              <p>Select a payroll run to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
