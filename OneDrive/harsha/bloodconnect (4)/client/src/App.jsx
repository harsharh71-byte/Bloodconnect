import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { SocketProvider } from "./context/SocketContext";
import MainLayout from "./layouts/MainLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import DonorRegisterPage from "./pages/DonorRegisterPage";
import FindDonorsPage from "./pages/FindDonorsPage";
import EmergencyRequestPage from "./pages/EmergencyRequestPage";
import DonorDashboardPage from "./pages/DonorDashboardPage";
import RecipientDashboardPage from "./pages/RecipientDashboardPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
function App() {
  return <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <MainLayout>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/donors" element={<FindDonorsPage />} />
              <Route path="/donor-register" element={<DonorRegisterPage />} />
              <Route path="/emergency-request" element={<EmergencyRequestPage />} />

              <Route
    path="/dashboard/donor"
    element={<ProtectedRoute allowedRoles={["donor", "admin"]}>
                    <DonorDashboardPage />
                  </ProtectedRoute>}
  />
              <Route
    path="/dashboard/recipient"
    element={<ProtectedRoute allowedRoles={["recipient", "donor", "admin"]}>
                    <RecipientDashboardPage />
                  </ProtectedRoute>}
  />
              <Route
    path="/dashboard/admin"
    element={<ProtectedRoute allowedRoles={["admin"]}>
                    <AdminDashboardPage />
                  </ProtectedRoute>}
  />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </MainLayout>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>;
}
export {
  App as default
};
