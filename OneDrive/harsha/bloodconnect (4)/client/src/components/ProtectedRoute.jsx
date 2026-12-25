import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, getDashboardPath } = useAuth();
  const location = useLocation();
  if (loading) {
    return <div className="max-w-7xl mx-auto px-6 py-20 text-center">
        <p className="text-sm text-slate-500">Verifying your session...</p>
      </div>;
  }
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }
  return <>{children}</>;
}
export {
  ProtectedRoute as default
};
