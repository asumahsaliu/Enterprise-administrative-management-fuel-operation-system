import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import Employees from './pages/admin/Employees';
import Payroll from './pages/admin/Payroll';
import FuelOps from './pages/admin/FuelOps';
import Assets from './pages/admin/Assets';
import Reports from './pages/admin/Reports';
import AuditLogs from './pages/admin/AuditLogs';

// Manager pages
import ManagerDashboard from './pages/manager/ManagerDashboard';
import Sales from './pages/manager/Sales';
import LeaveRequests from './pages/manager/LeaveRequests';
import Transfers from './pages/manager/Transfers';

// Employee pages
import EmployeeDashboard from './pages/employee/EmployeeDashboard';
import EmployeeLeave from './pages/employee/EmployeeLeave';
import EmployeeBanking from './pages/employee/EmployeeBanking';
import EmployeeAttendance from './pages/employee/EmployeeAttendance';

function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    if (user.role === 'admin') return <Navigate to="/admin" replace />;
    if (user.role === 'manager') return <Navigate to="/manager" replace />;
    return <Navigate to="/employee" replace />;
  }
  return <Layout>{children}</Layout>;
}

function AppRoutes() {
  const { user } = useAuth();
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'admin' ? '/admin' : user.role === 'manager' ? '/manager' : '/employee'} replace /> : <Login />} />
      <Route path="/" element={<Navigate to="/login" replace />} />

      {/* Admin routes */}
      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
      <Route path="/admin/employees" element={<ProtectedRoute roles={['admin']}><Employees /></ProtectedRoute>} />
      <Route path="/admin/payroll" element={<ProtectedRoute roles={['admin']}><Payroll /></ProtectedRoute>} />
      <Route path="/admin/fuel" element={<ProtectedRoute roles={['admin']}><FuelOps /></ProtectedRoute>} />
      <Route path="/admin/assets" element={<ProtectedRoute roles={['admin']}><Assets /></ProtectedRoute>} />
      <Route path="/admin/reports" element={<ProtectedRoute roles={['admin']}><Reports /></ProtectedRoute>} />
      <Route path="/admin/audit" element={<ProtectedRoute roles={['admin']}><AuditLogs /></ProtectedRoute>} />

      {/* Manager routes */}
      <Route path="/manager" element={<ProtectedRoute roles={['admin','manager']}><ManagerDashboard /></ProtectedRoute>} />
      <Route path="/manager/stations" element={<ProtectedRoute roles={['admin','manager']}><FuelOps /></ProtectedRoute>} />
      <Route path="/manager/sales" element={<ProtectedRoute roles={['admin','manager']}><Sales /></ProtectedRoute>} />
      <Route path="/manager/transfers" element={<ProtectedRoute roles={['manager']}><Transfers /></ProtectedRoute>} />
      <Route path="/manager/leaves" element={<ProtectedRoute roles={['admin','manager']}><LeaveRequests /></ProtectedRoute>} />

      {/* Employee routes */}
      <Route path="/employee" element={<ProtectedRoute roles={['admin','manager','employee']}><EmployeeDashboard /></ProtectedRoute>} />
      <Route path="/employee/payslips" element={<ProtectedRoute roles={['employee']}><EmployeeDashboard /></ProtectedRoute>} />
      <Route path="/employee/attendance" element={<ProtectedRoute roles={['employee']}><EmployeeAttendance /></ProtectedRoute>} />
      <Route path="/employee/leave" element={<ProtectedRoute roles={['employee']}><EmployeeLeave /></ProtectedRoute>} />
      <Route path="/employee/banking" element={<ProtectedRoute roles={['employee']}><EmployeeBanking /></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
