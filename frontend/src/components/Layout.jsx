import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navItems = {
  admin: [
    { path: '/admin', label: 'Dashboard', icon: '📊' },
    { path: '/admin/employees', label: 'Employees', icon: '👥' },
    { path: '/admin/payroll', label: 'Payroll', icon: '💰' },
    { path: '/admin/fuel', label: 'Fuel Operations', icon: '⛽' },
    { path: '/admin/assets', label: 'Assets', icon: '🚛' },
    { path: '/admin/reports', label: 'Reports', icon: '📈' },
    { path: '/admin/audit', label: 'Audit Logs', icon: '🔍' },
  ],
  manager: [
    { path: '/manager', label: 'Dashboard', icon: '📊' },
    { path: '/manager/stations', label: 'Stations', icon: '⛽' },
    { path: '/manager/sales', label: 'Sales', icon: '💵' },
    { path: '/manager/transfers', label: 'Transfers', icon: '🔄' },
    { path: '/manager/leaves', label: 'Leave Requests', icon: '📅' },
  ],
  employee: [
    { path: '/employee', label: 'My Dashboard', icon: '🏠' },
    { path: '/employee/payslips', label: 'Payslips', icon: '💰' },
    { path: '/employee/attendance', label: 'Attendance', icon: '⏰' },
    { path: '/employee/leave', label: 'Leave', icon: '📅' },
    { path: '/employee/banking', label: 'Banking', icon: '🏦' },
  ],
};

const roleColors = { admin: '#dc2626', manager: '#d97706', employee: '#059669' };

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const items = navItems[user?.role] || [];
  const roleColor = roleColors[user?.role] || '#666';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div style={{ display: 'flex', minHeight: '100vh', fontFamily: 'system-ui, sans-serif', background: '#f1f5f9' }}>
      {/* Sidebar */}
      <aside style={{ width: sidebarOpen ? 240 : 64, background: '#1a1a2e', color: 'white', display: 'flex', flexDirection: 'column', transition: 'width 0.2s', flexShrink: 0 }}>
        <div style={{ padding: '16px', borderBottom: '1px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', gap: 8, minHeight: 64 }}>
          <span style={{ fontSize: 24 }}>⛽</span>
          {sidebarOpen && <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>EAMFOS</div>
            <div style={{ fontSize: 10, color: '#94a3b8' }}>Fuel & Admin Platform</div>
          </div>}
        </div>

        <nav style={{ flex: 1, padding: '8px 0', overflowY: 'auto' }}>
          {items.map(item => {
            const active = location.pathname === item.path;
            return (
              <button key={item.path} onClick={() => navigate(item.path)}
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', background: active ? 'rgba(255,255,255,0.15)' : 'transparent', border: 'none', color: active ? 'white' : '#94a3b8', cursor: 'pointer', fontSize: 14, textAlign: 'left', borderLeft: active ? `3px solid ${roleColor}` : '3px solid transparent' }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>{item.icon}</span>
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div style={{ padding: 16, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          {sidebarOpen && <div style={{ marginBottom: 8 }}>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>{user?.name}</div>
            <div style={{ fontSize: 11, background: roleColor, color: 'white', padding: '2px 8px', borderRadius: 4, display: 'inline-block', marginTop: 4, textTransform: 'uppercase', fontWeight: 600 }}>{user?.role}</div>
          </div>}
          <button onClick={handleLogout} style={{ width: '100%', padding: '8px', background: 'rgba(220,38,38,0.2)', color: '#fca5a5', border: '1px solid rgba(220,38,38,0.3)', borderRadius: 6, cursor: 'pointer', fontSize: 13 }}>
            {sidebarOpen ? '🚪 Logout' : '🚪'}
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <header style={{ background: 'white', borderBottom: '1px solid #e2e8f0', padding: '0 24px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: '#64748b' }}>☰</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: roleColor, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: 700, fontSize: 14 }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14, color: '#1e293b' }}>{user?.name}</div>
              <div style={{ fontSize: 12, color: '#64748b', textTransform: 'capitalize' }}>{user?.role}</div>
            </div>
          </div>
        </header>

        <main style={{ flex: 1, overflow: 'auto', padding: 24 }}>
          {children}
        </main>
      </div>
    </div>
  );
}
