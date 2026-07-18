import { useEffect, useState } from 'react';
import api from '../../api/client';
import StatCard from '../../components/StatCard';

export default function EmployeeDashboard() {
  const [data, setData] = useState(null);

  useEffect(() => { api.get('/dashboard/employee').then(r => setData(r.data)); }, []);

  if (!data) return <div style={{ padding: 40, textAlign: 'center' }}>⏳ Loading your dashboard...</div>;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: '#1e293b' }}>Hello, {data.employee?.full_name?.split(' ')[0]} 👋</h1>
        <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 14 }}>{data.employee?.job_position} — {data.employee?.department}</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard title="Current Net Salary" value={`₵${(data.current_month_salary || 0).toLocaleString()}`} subtitle="This month" icon="💰" color="#059669" />
        <StatCard title="YTD Earnings" value={`₵${(data.ytd_earnings || 0).toLocaleString()}`} subtitle="Year to date" icon="📈" color="#0f3460" />
        {(data.leave_balances || []).filter(b => b.leave_type === 'annual').map(b => (
          <StatCard key={b.leave_type} title="Annual Leave" value={`${b.balance_days} days`} subtitle="Remaining balance" icon="📅" color="#d97706" />
        ))}
        <StatCard title="Payslips" value={data.payslips?.length || 0} subtitle="Total available" icon="📄" color="#7c3aed" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        {/* Profile card */}
        <div style={{ background: 'white', borderRadius: 12, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>👤 My Profile</h3>
          <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
            <div style={{ width: 60, height: 60, borderRadius: '50%', background: '#0f3460', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: 24, fontWeight: 700, flexShrink: 0 }}>
              {data.employee?.full_name?.[0]}
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: 16, color: '#1e293b' }}>{data.employee?.full_name}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>{data.employee?.employee_code}</div>
              <span style={{ fontSize: 11, background: '#dcfce7', color: '#166534', padding: '2px 8px', borderRadius: 10, fontWeight: 600 }}>ACTIVE</span>
            </div>
          </div>
          {[['Department', data.employee?.department], ['Position', data.employee?.job_position], ['Email', data.employee?.contact_email], ['Phone', data.employee?.contact_phone], ['Started', data.employee?.employment_start]].map(([k, v]) => (
            <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f8fafc', fontSize: 13 }}>
              <span style={{ color: '#94a3b8' }}>{k}</span>
              <span style={{ fontWeight: 500, color: '#374151' }}>{v || 'N/A'}</span>
            </div>
          ))}
        </div>

        {/* Leave balances */}
        <div style={{ background: 'white', borderRadius: 12, padding: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>📅 Leave Balances</h3>
          {(data.leave_balances || []).map(b => (
            <div key={b.leave_type} style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                <span style={{ fontWeight: 500, textTransform: 'capitalize' }}>{b.leave_type} Leave</span>
                <span style={{ fontWeight: 700, color: b.balance_days < 5 ? '#dc2626' : '#059669' }}>{b.balance_days} days</span>
              </div>
              <div style={{ height: 8, background: '#e2e8f0', borderRadius: 4 }}>
                <div style={{ height: '100%', background: b.balance_days < 5 ? '#dc2626' : '#059669', borderRadius: 4, width: `${Math.min(100, (b.balance_days / 30) * 100)}%` }} />
              </div>
            </div>
          ))}

          <h3 style={{ margin: '20px 0 12px', color: '#1e293b', fontSize: 15 }}>🏦 Bank Account</h3>
          {data.bank_account ? (
            <div style={{ background: '#f0f4ff', borderRadius: 8, padding: 14 }}>
              <div style={{ fontWeight: 600, color: '#0f3460', marginBottom: 4 }}>{data.bank_account.bank_code}</div>
              <div style={{ fontSize: 13, color: '#64748b' }}>{data.bank_account.account_name}</div>
              <div style={{ fontSize: 12, color: '#94a3b8', fontFamily: 'monospace' }}>{data.bank_account.account_number_enc}</div>
              <div style={{ marginTop: 4, fontSize: 11, color: '#059669' }}>✓ Verified</div>
            </div>
          ) : (
            <div style={{ color: '#94a3b8', fontSize: 13 }}>No bank account linked</div>
          )}
        </div>
      </div>

      {/* Recent Payslips */}
      <div style={{ background: 'white', borderRadius: 12, padding: 20, marginTop: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>💰 Recent Payslips</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
              {['Period', 'Gross', 'Tax', 'Pension', 'Net Salary', 'Status'].map(h => (
                <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(data.payslips || []).slice(-6).reverse().map(p => (
              <tr key={p.id} style={{ borderBottom: '1px solid #f8fafc' }}>
                <td style={{ padding: '8px 12px' }}>{p.period_start}</td>
                <td style={{ padding: '8px 12px' }}>₵{p.gross_salary?.toLocaleString()}</td>
                <td style={{ padding: '8px 12px', color: '#dc2626' }}>-₵{p.income_tax?.toLocaleString()}</td>
                <td style={{ padding: '8px 12px', color: '#dc2626' }}>-₵{p.pension_deduction?.toLocaleString()}</td>
                <td style={{ padding: '8px 12px', fontWeight: 700, color: '#059669' }}>₵{p.net_salary?.toLocaleString()}</td>
                <td style={{ padding: '8px 12px' }}><span style={{ background: p.run_status === 'paid' ? '#dcfce7' : '#fef3c7', color: p.run_status === 'paid' ? '#166534' : '#92400e', padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>{p.run_status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
