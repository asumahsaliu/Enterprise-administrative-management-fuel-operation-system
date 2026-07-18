import { useEffect, useState } from 'react';
import api from '../../api/client';

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ full_name: '', national_id: '', department: '', job_position: '', contact_email: '', contact_phone: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    const params = {};
    if (search) params.search = search;
    if (statusFilter) params.status = statusFilter;
    const res = await api.get('/employees', { params });
    setEmployees(res.data.employees);
  };

  useEffect(() => { load(); }, [search, statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError(''); setSuccess('');
    try {
      await api.post('/employees', form);
      setSuccess('Employee registered successfully.');
      setShowForm(false);
      setForm({ full_name: '', national_id: '', department: '', job_position: '', contact_email: '', contact_phone: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Failed to create employee');
    }
  };

  const handleStatusChange = async (id, status) => {
    await api.patch(`/employees/${id}/status`, { status });
    load();
  };

  const statusColor = { active: '#059669', inactive: '#dc2626', on_leave: '#d97706' };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>👥 Employee Management</h1>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>{employees.length} employees found</p>
        </div>
        <button onClick={() => setShowForm(!showForm)} style={{ padding: '10px 20px', background: '#0f3460', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>
          {showForm ? '✕ Cancel' : '+ Add Employee'}
        </button>
      </div>

      {success && <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>{success}</div>}
      {error && <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', color: '#dc2626', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>{error}</div>}

      {showForm && (
        <div style={{ background: 'white', borderRadius: 12, padding: 24, marginBottom: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b' }}>Register New Employee</h3>
          <form onSubmit={handleCreate}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {[['full_name', 'Full Name', 'text'], ['national_id', 'National ID', 'text'], ['department', 'Department', 'text'], ['job_position', 'Job Position', 'text'], ['contact_email', 'Email', 'email'], ['contact_phone', 'Phone', 'tel']].map(([key, label, type]) => (
                <div key={key}>
                  <label style={{ display: 'block', marginBottom: 6, fontWeight: 500, fontSize: 13, color: '#374151' }}>{label}</label>
                  <input type={type} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
                    required={['full_name', 'national_id', 'department', 'job_position'].includes(key)}
                    style={{ width: '100%', padding: '9px 12px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
              <button type="submit" style={{ padding: '10px 24px', background: '#059669', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}>Save Employee</button>
              <button type="button" onClick={() => setShowForm(false)} style={{ padding: '10px 24px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: 6, cursor: 'pointer' }}>Cancel</button>
            </div>
          </form>
        </div>
      )}

      <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
          <input placeholder="Search by name, ID, department..." value={search} onChange={e => setSearch(e.target.value)}
            style={{ flex: 1, padding: '9px 14px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }} />
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            style={{ padding: '9px 14px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="on_leave">On Leave</option>
          </select>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #f1f5f9', background: '#f8fafc' }}>
                {['Employee ID', 'Name', 'Department', 'Position', 'Status', 'Since', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '10px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600, whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => (
                <tr key={emp.id} style={{ borderBottom: '1px solid #f8fafc' }}>
                  <td style={{ padding: '10px 12px', fontFamily: 'monospace', fontSize: 11, color: '#0f3460' }}>{emp.employee_code}</td>
                  <td style={{ padding: '10px 12px', fontWeight: 500 }}>{emp.full_name}</td>
                  <td style={{ padding: '10px 12px', color: '#64748b' }}>{emp.department}</td>
                  <td style={{ padding: '10px 12px', color: '#64748b' }}>{emp.job_position}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ background: (statusColor[emp.employment_status] || '#666') + '20', color: statusColor[emp.employment_status] || '#666', padding: '3px 10px', borderRadius: 20, fontSize: 12, fontWeight: 600, textTransform: 'capitalize' }}>
                      {emp.employment_status?.replace('_', ' ')}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px', color: '#94a3b8', fontSize: 12 }}>{emp.employment_start}</td>
                  <td style={{ padding: '10px 12px' }}>
                    {emp.employment_status === 'active' ? (
                      <button onClick={() => handleStatusChange(emp.id, 'inactive')} style={{ padding: '4px 10px', background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}>Deactivate</button>
                    ) : (
                      <button onClick={() => handleStatusChange(emp.id, 'active')} style={{ padding: '4px 10px', background: '#dcfce7', color: '#059669', border: 'none', borderRadius: 4, cursor: 'pointer', fontSize: 11 }}>Activate</button>
                    )}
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
