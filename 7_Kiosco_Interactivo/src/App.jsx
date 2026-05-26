import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import KioskMenu from './pages/KioskMenu';
import KioskRegister from './pages/KioskRegister';
import KioskPrestamo from './pages/KioskPrestamo';
import KioskLoanSuccess from './pages/KioskLoanSuccess';
import KioskDevolucion from './pages/KioskDevolucion';
import KioskCheckIn from './pages/KioskCheckIn';
import AdminReports from './pages/AdminReports';
import LoanDashboard from './pages/LoanDashboard';
import './index.css';

function App() {
  return (
    <Router>
      <Routes>
        {/* Kiosk - Main entry point */}
        <Route path="/" element={<Navigate to="/kiosk" replace />} />
        <Route path="/kiosk" element={<KioskMenu />} />
        <Route path="/kiosk/ingreso" element={<KioskRegister />} />
        <Route path="/kiosk/prestamo" element={<KioskPrestamo />} />
        <Route path="/kiosk/devolucion" element={<KioskDevolucion />} />
        <Route path="/kiosk/checkin" element={<KioskCheckIn />} />
        <Route path="/kiosk/success" element={<KioskLoanSuccess />} />

        {/* Admin Panel */}
        <Route path="/admin" element={<AdminReports />} />
        <Route path="/admin/dashboard" element={<LoanDashboard />} />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/kiosk" replace />} />
      </Routes>
    </Router>
  );
}

export default App;

