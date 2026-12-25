import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, setAuthToken } from "../services/api";
const AuthContext = createContext(null);
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [hasDonorProfile, setHasDonorProfile] = useState(false);
  const [loading, setLoading] = useState(true);
  const applySession = useCallback(
    (nextUser, nextToken, donorProfileExists = false) => {
      setAuthToken(nextToken);
      setToken(nextToken);
      setUser(nextUser);
      setHasDonorProfile(donorProfileExists);
    },
    []
  );
  const refreshSession = useCallback(async () => {
    try {
      const res = await api.get("/auth/session");
      if (res.data.authenticated && res.data.user) {
        applySession(res.data.user, res.data.token, Boolean(res.data.hasDonorProfile));
      } else {
        applySession(null, null, false);
      }
    } catch {
      applySession(null, null, false);
    } finally {
      setLoading(false);
    }
  }, [applySession]);
  useEffect(() => {
    refreshSession();
  }, [refreshSession]);
  const login = useCallback(
    async (email, password) => {
      const res = await api.post("/auth/login", { email, password });
      applySession(res.data.user, res.data.token, Boolean(res.data.hasDonorProfile));
      return res.data.user;
    },
    [applySession]
  );
  const demoLogin = useCallback(
    async (role) => {
      const res = await api.post("/auth/demo-login", { role });
      applySession(res.data.user, res.data.token, Boolean(res.data.hasDonorProfile));
      return res.data.user;
    },
    [applySession]
  );
  const register = useCallback(
    async (payload) => {
      const res = await api.post("/auth/register", payload);
      applySession(res.data.user, res.data.token, false);
      return res.data.user;
    },
    [applySession]
  );
  const bootstrapAdmin = useCallback(
    async (payload) => {
      const res = await api.post("/auth/bootstrap-admin", payload);
      applySession(res.data.user, res.data.token, false);
      return res.data.user;
    },
    [applySession]
  );
  const logout = useCallback(async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      applySession(null, null, false);
    }
  }, [applySession]);
  const updateUserLocal = useCallback((updated) => {
    setUser(updated);
  }, []);
  const getDashboardPath = useCallback(
    (role) => {
      const r = role || user?.role;
      if (r === "admin") return "/dashboard/admin";
      if (r === "recipient") return "/dashboard/recipient";
      return "/dashboard/donor";
    },
    [user?.role]
  );
  return <AuthContext.Provider
    value={{
      user,
      token,
      hasDonorProfile,
      loading,
      login,
      demoLogin,
      register,
      bootstrapAdmin,
      logout,
      refreshSession,
      setHasDonorProfile,
      updateUserLocal,
      getDashboardPath
    }}
  >
      {children}
    </AuthContext.Provider>;
}
function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
export {
  AuthProvider,
  useAuth
};
