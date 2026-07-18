import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/client';

export default function EmployeeBanking() {
  const { user } = useAuth();
  const empId = user?.employee_id;
  const [balance, setBalance] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [linkForm, setLinkForm] = useState({ bank_code: '', account_number: '', account_name: '' });
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (!empId) return;
    setLoading(true);
    Promise.all([
      api.get(`/banking/accounts/${empId}/balance`).catch(() => null),
      api.get(`/banking/accounts/${empId}/transactions`).catch(() => ({ data: { transactions: [] } }))
    ]).then(([balRes, txnRes]) => {
      setBalance(balRes?.data || null);
      setTransactions(txnRes.data.transactions || []);
      setLoading(false);
    });
  }, [empId]);

  const linkAccount = async (e) => {
    e.preventDefault(); setMsg({ type: '', text: '' });
    try {
      await api.post('/banking/accounts/link', { employee_id: empId, ...linkForm });
      setMsg({ type: 'success', text: 'Bank account linked successfully!' });
      setLinkForm({ bank_code: '', account_number: '', account_name: '' });
      const balRes = await api.get(`/banking/accounts/${empId}/balance`).catch(() => null);
      setBalance(balRes?.data || null);
    } catch (err) { setMsg({ type: 'error', text: err.response?.data?.error?.message || 'Failed to link account' }); }
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>⏳ Loading banking info...</div>;

  return (
    <div>
      <h1 style={{ margin: '0 0 24px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>🏦 Banking Services</h1>

      {msg.text && <div style={{ background: msg.type === 'error' ? '#fee2e2' : '#dcfce7', border: `1px solid ${msg.type === 'error' ? '#fca5a5' : '#86efac'}`, color: msg.type === 'error' ? '#dc2626' : '#166534', padding: '12px 16px', borderRadius: 8, marginBottom: 16 }}>{msg.text}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        {balance ? (
          <div style={{ background: 'linear-gradient(135deg, #0f3460, #16213e)', borderRadius: 16, padding: 28, color: 'white' }}>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginBottom: 4 }}>Available Balance</div>
            <div style={{ fontSize: 36, fontWeight: 700, marginBottom: 8 }}>₵{balance.balance?.toLocaleString()}</div>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>{balance.bank_code} — {balance.account_name}</div>
            <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', marginTop: 4 }}>Updated: {new Date(balance.as_of).toLocaleTimeString()}</div>
          </div>
        ) : (
          <div style={{ background: 'white', borderRadius: 16, padding: 28, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>🏦</div>
              <div>No bank account linked</div>
            </div>
          </div>
        )}

        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>Link Bank Account</h3>
          <form onSubmit={linkAccount}>
            {[['bank_code', 'Bank Code (e.g. GCB)', 'text'], ['account_number', 'Account Number', 'text'], ['account_name', 'Account Name', 'text']].map(([key, label, type]) => (
              <div key={key} style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', marginBottom: 4, fontSize: 12, color: '#64748b' }}>{label}</label>
                <input type={type} value={linkForm[key]} onChange={e => setLinkForm({ ...linkForm, [key]: e.target.value })} required style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13, boxSizing: 'border-box' }} />
              </div>
            ))}
            <button type="submit" style={{ width: '100%', padding: '10px', background: '#0f3460', color: 'white', border: 'none', borderRadius: 6, cursor: 'pointer', fontWeight: 600 }}>Link Account</button>
          </form>
        </div>
      </div>

      <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
        <h3 style={{ margin: '0 0 16px', color: '#1e293b', fontSize: 15 }}>Transaction History (Last 90 Days)</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
          <thead>
            <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
              {['Date', 'Description', 'Amount', 'Balance'].map(h => (
                <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {transactions.map(txn => (
              <tr key={txn.id} style={{ borderBottom: '1px solid #f8fafc' }}>
                <td style={{ padding: '10px 12px', color: '#94a3b8' }}>{txn.date}</td>
                <td style={{ padding: '10px 12px' }}>{txn.description}</td>
                <td style={{ padding: '10px 12px', fontWeight: 600, color: txn.amount > 0 ? '#059669' : '#dc2626' }}>
                  {txn.amount > 0 ? '+' : ''}₵{Math.abs(txn.amount).toLocaleString()}
                </td>
                <td style={{ padding: '10px 12px', color: '#64748b' }}>₵{txn.balance?.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
