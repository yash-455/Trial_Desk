import React, { useEffect } from "react"
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom"
import Landing from "./Landing"
import Login from "./Login"
import Register from "./Register"
import ForgotPassword from "./ForgotPassword"
import VerifyOtp from "./VerifyOtp"
import ResetPassword from "./ResetPassword"
import Dashboard from "./Dashboard"
import Cases from "./Cases"
import Hearings from "./Hearings"
import CaseDetail from "./CaseDetail"
import AddCase from "./Addcase"
import EditCase from "./Editcase"
import ScheduleHearing from "./Schedulehearing"
import Documents from "./Documents"
import AddDocument from "./Adddocument"
import Assistant from "./Assistant"
import Clients from "./Clients"
import AddClient from "./AddClient"
import EditClient from "./EditClient" 
import ClientDetail from "./ClientDetail"
import UserDetail from "./UserDetail"
import EditUser from "./EditUser"
import AdminDashboard from "./AdminDashboard"
import AdminUsers from "./AdminUsers"
import AdminUserDetail from "./AdminUserDetail"
import AdminUserEdit from "./AdminUserEdit"
import AdminAIManagement from "./AdminAIManagement"
import PrivacyPolicy from "./PrivacyPolicy"
import TermsOfService from "./TermsOfService"
import ContactUs from "./ContactUs"

/* ── Scroll to top on every route change ──────────────────────
   React Router is an SPA router — the browser never resets the
   scroll position between route changes on its own. This tiny
   component listens for pathname changes and scrolls to (0,0).
────────────────────────────────────────────────────────────── */
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" })
  }, [pathname])
  return null
}

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <Routes>
        {/* Intro page is now the first thing the user sees */}
        <Route path="/" element={<Landing />} /> 
        <Route path="/login" element={<Login />} /> 
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-otp" element={<VerifyOtp />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/cases" element={<Cases />} />
        <Route path="/cases/add" element={<AddCase />} />
        <Route path="/cases/edit/:id" element={<EditCase />} />
        <Route path="/cases/:id" element={<CaseDetail />} />
        <Route path="/hearings" element={<Hearings />} />
        <Route path="/hearings/schedule" element={<ScheduleHearing />} />
        <Route path="/documents" element={<Documents />} />
        <Route path="/documents/adddocument" element={<AddDocument />} />
        <Route path="/assistant" element={<Assistant />} />
        <Route path="/clients" element={<Clients />} />
        <Route path="/profile" element={<UserDetail />} />
        <Route path="/profile/edit" element={<EditUser />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="/admin/dashboard" element={<AdminDashboard />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/users/:userId" element={<AdminUserDetail />} />
        <Route path="/admin/users/:userId/edit" element={<AdminUserEdit />} />
        <Route path="/admin/ai" element={<AdminAIManagement />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms-of-service" element={<TermsOfService />} />
        <Route path="/contact" element={<ContactUs />} />
        <Route path="/clients/add" element={<AddClient />} />
        <Route path="/clients/edit/:id" element={<EditClient />} />
        <Route path="/clients/:id" element={<ClientDetail />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
