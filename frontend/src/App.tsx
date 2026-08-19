import { Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Home } from './pages/Home';
import { Courts } from './pages/Courts';
import { Pricing } from './pages/Pricing';
import { Contact } from './pages/Contact';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Terms } from './pages/Terms';
import { Privacy } from './pages/Privacy';
import { Book } from './pages/Book';
import { BookingConfirmation } from './pages/BookingConfirmation';
import { Dashboard } from './pages/Dashboard';
import { Admin } from './pages/Admin';
import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminSchedule } from './pages/admin/AdminSchedule';
import { AdminCustomers } from './pages/admin/AdminCustomers';
import { AdminSettings } from './pages/admin/AdminSettings';
import { AdminReports } from './pages/admin/AdminReports';
import { RequireAuth, RequireStaff } from './components/RequireAuth';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="courts" element={<Courts />} />
        <Route path="pricing" element={<Pricing />} />
        <Route path="contact" element={<Contact />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="terms" element={<Terms />} />
        <Route path="privacy" element={<Privacy />} />
        <Route
          path="book"
          element={
            <RequireAuth>
              <Book />
            </RequireAuth>
          }
        />
        <Route
          path="book/:bookingId/confirmation"
          element={
            <RequireAuth>
              <BookingConfirmation />
            </RequireAuth>
          }
        />
        <Route
          path="dashboard"
          element={
            <RequireAuth>
              <Dashboard />
            </RequireAuth>
          }
        />
        <Route
          path="admin"
          element={
            <RequireStaff>
              <Admin />
            </RequireStaff>
          }
        >
          <Route index element={<Navigate to="overview" replace />} />
          <Route path="overview" element={<AdminOverview />} />
          <Route path="schedule" element={<AdminSchedule />} />
          <Route path="customers" element={<AdminCustomers />} />
          <Route path="settings" element={<AdminSettings />} />
          <Route path="reports" element={<AdminReports />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}