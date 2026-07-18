import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import api from '../../api/client';

export default function Reports() {
  const [performance, setPerformance] = useState(null);
  const [employeeSummary, setEmployeeSummary] = useState(null);
  const [payrollSummary, setPayrollSummary] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [stations, setStations] = useState([]);
  const [selectedStation, setSelectedStation] = useState('');
  const [activeTab, setActiveTab] = useState('station');

  useEffect(() => {
    api.get('/reports/station-performance').then(r => setPerformance(r.data));
    api.get('/reports/employee-summary').then(r => setEmployeeSummary(r.data));
    api.get('/reports/payroll-summary').then(r => setPayrollSummary(r.data));
    api.get('/fuel/stations').then(r => { setStations(r.data.stations); if (r.data.stations.length > 0) setSelectedStation(r.data.stations[0].id); });
  }, []);

  useEffect(() => {
    if (selectedStation) {
      api.get(`/reports/fuel-demand/${selectedStation}`).then(r => setForecast(r.data));
    }
  }, [selectedStation]);

  const tabs = [['station', 'Station Performance'], ['employee', 'Employee Report'], ['payroll', 'Payroll Report'], ['forecast', 'AI Fuel Forecast']];

  return (
    <div>
      <h1 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 700, color: '#1e293b' }}>📈 Reports & Analytics</h1>
      <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        {tabs.map(([t, label]) => (
          <button key={t} onClick={() => setActiveTab(t)} style={{ padding: '8px 16px', background: activeTab === t ? '#0f3460' : 'white', color: activeTab === t ? 'white' : '#64748b', border: '1px solid', borderColor: activeTab === t ? '#0f3460' : '#e2e8f0', borderRadius: 6, cursor: 'pointer', fontWeight: activeTab === t ? 600 : 400 }}>
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'station' && performance && (
        <div>
          <div style={{ background: 'white', borderRadius: 12, padding: 20, marginBottom: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
            <h3 style={{ margin: '0 0 16px', color: '#1e293b' }}>Station Performance Comparison</h3>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={performance.stations}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="station_name" tick={{ fontSize: 11 }} />
                <YAxis yAxisId="left" tickFormatter={v => `₵${(v/1000000).toFixed(1)}M`} />
                <YAxis yAxisId="right" orientation="right" tickFormatter={v => `${(v/1000).toFixed(0)}KL`} />
                <Tooltip formatter={(v, name) => [name === 'total_revenue' ? `₵${v.toLocaleString()}` : `${v.toLocaleString()} L`, name === 'total_revenue' ? 'Revenue' : 'Volume']} />
                <Bar yAxisId="left" dataKey="total_revenue" fill="#0f3460" name="total_revenue" />
                <Bar yAxisId="right" dataKey="total_volume" fill="#e94560" name="total_volume" />
                <Legend />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12 }}>
            {performance.stations.map(s => (
              <div key={s.station_id} style={{ background: 'white', borderRadius: 10, padding: 16, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
                <div style={{ fontWeight: 700, marginBottom: 8, color: '#1e293b' }}>{s.station_name}</div>
                <div style={{ fontSize: 13, color: '#64748b' }}>Revenue: <strong style={{ color: '#059669' }}>₵{s.total_revenue?.toLocaleString()}</strong></div>
                <div style={{ fontSize: 13, color: '#64748b' }}>Volume: <strong>{s.total_volume?.toLocaleString()} L</strong></div>
                <div style={{ fontSize: 13, color: '#64748b' }}>Stock: <strong>{s.current_stock?.toLocaleString()} L</strong></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'employee' && employeeSummary && (
        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b' }}>Employee Summary</h3>
          <div style={{ display: 'flex', gap: 20, marginBottom: 20 }}>
            <div style={{ textAlign: 'center', padding: 16, background: '#f0f4ff', borderRadius: 8 }}>
              <div style={{ fontSize: 32, fontWeight: 700, color: '#0f3460' }}>{employeeSummary.total}</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Total</div>
            </div>
            <div style={{ textAlign: 'center', padding: 16, background: '#f0fdf4', borderRadius: 8 }}>
              <div style={{ fontSize: 32, fontWeight: 700, color: '#059669' }}>{employeeSummary.active}</div>
              <div style={{ fontSize: 12, color: '#64748b' }}>Active</div>
            </div>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                {['Department', 'Total', 'Active', 'Inactive', 'On Leave'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries(employeeSummary.by_department || {}).map(([dept, stats]) => (
                <tr key={dept} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '8px 12px', fontWeight: 500 }}>{dept}</td>
                  <td style={{ padding: '8px 12px' }}>{stats.total}</td>
                  <td style={{ padding: '8px 12px', color: '#059669' }}>{stats.active || 0}</td>
                  <td style={{ padding: '8px 12px', color: '#dc2626' }}>{stats.inactive || 0}</td>
                  <td style={{ padding: '8px 12px', color: '#d97706' }}>{stats.on_leave || 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'payroll' && payrollSummary && (
        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <h3 style={{ margin: '0 0 16px', color: '#1e293b' }}>Payroll Run History</h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                {['Period', 'Employees', 'Total Gross', 'Total Net', 'Avg Net', 'Status'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', color: '#64748b', fontWeight: 600 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {payrollSummary.payroll_runs.map(run => (
                <tr key={run.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                  <td style={{ padding: '8px 12px', fontWeight: 500 }}>{run.period_start}</td>
                  <td style={{ padding: '8px 12px' }}>{run.employee_count}</td>
                  <td style={{ padding: '8px 12px' }}>₵{run.total_gross?.toLocaleString()}</td>
                  <td style={{ padding: '8px 12px', fontWeight: 600, color: '#059669' }}>₵{run.total_net?.toLocaleString()}</td>
                  <td style={{ padding: '8px 12px' }}>₵{run.avg_net?.toLocaleString()}</td>
                  <td style={{ padding: '8px 12px' }}><span style={{ background: run.status === 'paid' ? '#dcfce7' : '#fef3c7', color: run.status === 'paid' ? '#166534' : '#92400e', padding: '2px 8px', borderRadius: 10, fontSize: 11, fontWeight: 600, textTransform: 'uppercase' }}>{run.status?.replace('_', ' ')}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'forecast' && (
        <div style={{ background: 'white', borderRadius: 12, padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.08)' }}>
          <div style={{ display: 'flex', gap: 12, marginBottom: 20, alignItems: 'center' }}>
            <h3 style={{ margin: 0, color: '#1e293b' }}>🤖 AI Fuel Demand Forecast (7 Days)</h3>
            <select value={selectedStation} onChange={e => setSelectedStation(e.target.value)} style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: 13 }}>
              {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          {forecast && (
            <div>
              <div style={{ marginBottom: 16, padding: 12, background: '#f0f4ff', borderRadius: 8, fontSize: 13 }}>
                <strong>Station:</strong> {stations.find(s => s.id === forecast.station_id)?.name} | <strong>Fuel:</strong> {forecast.fuel_type} | <strong>Avg Daily:</strong> {forecast.average_daily_litres?.toLocaleString()} L
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <LineChart data={forecast.forecast_7_days.map((v, i) => ({ day: `Day ${i + 1}`, forecast: v }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="day" />
                  <YAxis tickFormatter={v => `${v.toLocaleString()}L`} />
                  <Tooltip formatter={v => [`${v.toLocaleString()} L`, 'Forecast']} />
                  <Line type="monotone" dataKey="forecast" stroke="#0f3460" strokeWidth={2} dot={{ fill: '#e94560', r: 5 }} />
                </LineChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
                {forecast.forecast_7_days.map((v, i) => (
                  <div key={i} style={{ textAlign: 'center', padding: '10px 14px', background: '#f8fafc', borderRadius: 8, minWidth: 80 }}>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>Day {i + 1}</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#0f3460' }}>{v.toLocaleString()}</div>
                    <div style={{ fontSize: 10, color: '#64748b' }}>litres</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
