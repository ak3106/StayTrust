import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import AppShell from './layouts/AppShell.jsx'
import LoginPage from './pages/auth/LoginPage.jsx'
import RegisterPage from './pages/auth/RegisterPage.jsx'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx'
import ResetPasswordPage from './pages/auth/ResetPasswordPage.jsx'
import DashboardPage from './pages/dashboard/DashboardPage.jsx'
import PropertiesPage from './pages/properties/PropertiesPage.jsx'
import PropertyDetailPage from './pages/properties/PropertyDetailPage.jsx'
import PropertyFormPage from './pages/properties/PropertyFormPage.jsx'
import MyPropertiesPage from './pages/properties/MyPropertiesPage.jsx'
import RequestStayPage from './pages/stays/RequestStayPage.jsx'
import StaysPage from './pages/stays/StaysPage.jsx'
import StayDetailPage from './pages/stays/StayDetailPage.jsx'
import ReviewPage from './pages/reviews/ReviewPage.jsx'
import ProfilePage from './pages/profiles/ProfilePage.jsx'
import ProfileSettingsPage from './pages/profiles/ProfileSettingsPage.jsx'
import { BookingsPage, ComplaintsPage, DepositsPage, FavouritesPage, InspectionsPage, NotificationsPage, OperationsPage, PreferencesPage } from './pages/platform/PlatformPages.jsx'
import BookingRequestPage from './pages/bookings/BookingRequestPage.jsx'
import HomePage from './pages/home/HomePage.jsx'

function LoadingScreen() {
  return <div className="full-loading"><span className="spinner spinner-dark" /></div>
}

function RequireAuth() {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()
  if (isLoading) return <LoadingScreen />
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

function RequireRole({ role }) {
  const { user } = useAuth()
  if (user?.role !== role) return <Navigate to="/dashboard" replace />
  return <Outlet />
}

function PublicOnly() {
  const { isAuthenticated, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />
}

export default function Router() {
  return (
    <Routes>
      <Route element={<PublicOnly />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>
      <Route path="/properties" element={<PropertiesPage />} />
      <Route path="/properties/:id" element={<PropertyDetailPage />} />
      <Route path="/profiles/:id" element={<ProfilePage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/profile" element={<ProfilePage self />} />
          <Route path="/settings/profile" element={<ProfileSettingsPage />} />
          <Route path="/stays" element={<StaysPage />} />
          <Route path="/stays/:id" element={<StayDetailPage />} />
          <Route path="/stays/:id/review" element={<ReviewPage />} />
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="/complaints" element={<ComplaintsPage />} />
          <Route path="/deposits" element={<DepositsPage />} />
          <Route path="/inspections" element={<InspectionsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/passport" element={<ProfilePage self />} />
          <Route element={<RequireRole role="tenant" />}>
            <Route path="/saved" element={<FavouritesPage />} />
            <Route path="/preferences" element={<PreferencesPage />} />
          </Route>
          <Route path="/properties/:propertyId/request" element={<RequestStayPage />} />
          <Route path="/properties/:propertyId/book" element={<BookingRequestPage />} />
          <Route element={<RequireRole role="landlord" />}>
            <Route path="/properties/mine" element={<MyPropertiesPage />} />
            <Route path="/properties/new" element={<PropertyFormPage />} />
            <Route path="/properties/:id/edit" element={<PropertyFormPage edit />} />
            <Route path="/properties/:id/manage" element={<OperationsPage />} />
          </Route>
        </Route>
      </Route>
      <Route path="/" element={<HomePage />} />
      <Route path="*" element={<Navigate to="/properties" replace />} />
    </Routes>
  )
}
