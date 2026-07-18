export default function StatCard({ title, value, subtitle, icon, color = '#0f3460', trend }) {
  return (
    <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)', borderLeft: `4px solid ${color}` }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <p style={{ margin: 0, fontSize: 13, color: '#64748b', fontWeight: 500 }}>{title}</p>
          <p style={{ margin: '6px 0 4px', fontSize: 26, fontWeight: 700, color: '#1e293b' }}>{value}</p>
          {subtitle && <p style={{ margin: 0, fontSize: 12, color: '#94a3b8' }}>{subtitle}</p>}
          {trend !== undefined && (
            <p style={{ margin: '4px 0 0', fontSize: 12, color: trend >= 0 ? '#059669' : '#dc2626' }}>
              {trend >= 0 ? '↑' : '↓'} {Math.abs(trend)}% vs last period
            </p>
          )}
        </div>
        <div style={{ width: 48, height: 48, borderRadius: 12, background: color + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>
          {icon}
        </div>
      </div>
    </div>
  );
}
