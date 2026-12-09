import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { ProtectedRoute, PublicOnlyRoute } from './components/auth/ProtectedRoute';
import { AdminProtectedRoute, AdminPublicOnlyRoute } from './components/auth/AdminProtectedRoute';
import PublicLayout from './components/layout/PublicLayout';
import OrgDashboardLayout from './components/layout/OrgDashboardLayout';
import AdminLayout from './components/layout/AdminLayout';
import HomePage from './pages/HomePage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import OrgDashboardPage from './pages/dashboard/OrgDashboardPage';
import EventsListPage from './pages/events/EventsListPage';
import CreateEventPage from './pages/events/CreateEventPage';
import EventManageShell from './pages/events/EventManageShell';
import EventOverviewTab from './pages/events/EventOverviewTab';
import EventDetailsEditTab from './pages/events/EventDetailsEditTab';
import LandingPageBuilderTab from './pages/events/LandingPageBuilderTab';
import FormBuilderTab from './pages/events/FormBuilderTab';
import TicketCategoriesTab from './pages/events/TicketCategoriesTab';
import ParticipantsTab from './pages/events/ParticipantsTab';
import PublicEventPage from './pages/public/PublicEventPage';
import RegistrationConfirmationPage from './pages/public/RegistrationConfirmationPage';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminOrganizationsPage from './pages/admin/AdminOrganizationsPage';
import AdminEventsPage from './pages/admin/AdminEventsPage';
import { Card } from './components/ui';

function PlaceholderTab({ title }) {
  return (
    <Card>
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-1 text-sm text-slate-600">Coming in the upcoming phase.</p>
    </Card>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AdminAuthProvider>
          <Routes>
            <Route
              path="/"
              element={
                <PublicLayout>
                  <HomePage />
                </PublicLayout>
              }
            />
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <PublicLayout>
                    <LoginPage />
                  </PublicLayout>
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <PublicLayout>
                    <RegisterPage />
                  </PublicLayout>
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <OrgDashboardLayout>
                    <OrgDashboardPage />
                  </OrgDashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/events"
              element={
                <ProtectedRoute>
                  <OrgDashboardLayout>
                    <EventsListPage />
                  </OrgDashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/new"
              element={
                <ProtectedRoute>
                  <OrgDashboardLayout>
                    <CreateEventPage />
                  </OrgDashboardLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:eventId"
              element={
                <ProtectedRoute>
                  <OrgDashboardLayout>
                    <EventManageShell />
                  </OrgDashboardLayout>
                </ProtectedRoute>
              }
            >
              <Route index element={<EventOverviewTab />} />
              <Route path="details" element={<EventDetailsEditTab />} />
              <Route path="landing-page" element={<LandingPageBuilderTab />} />
              <Route path="form-builder" element={<FormBuilderTab />} />
              <Route path="tickets" element={<TicketCategoriesTab />} />
              <Route path="participants" element={<ParticipantsTab />} />
            </Route>
            <Route path="/event/:slug" element={<PublicEventPage />} />
            <Route path="/registration/:code" element={<RegistrationConfirmationPage />} />
            <Route
              path="/admin/login"
              element={
                <AdminPublicOnlyRoute>
                  <AdminLoginPage />
                </AdminPublicOnlyRoute>
              }
            />
            <Route
              path="/admin/dashboard"
              element={
                <AdminProtectedRoute>
                  <AdminLayout>
                    <AdminDashboardPage />
                  </AdminLayout>
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/organizations"
              element={
                <AdminProtectedRoute>
                  <AdminLayout>
                    <AdminOrganizationsPage />
                  </AdminLayout>
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/admin/events"
              element={
                <AdminProtectedRoute>
                  <AdminLayout>
                    <AdminEventsPage />
                  </AdminLayout>
                </AdminProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          </AdminAuthProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
