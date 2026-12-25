import { useCallback, useEffect, useState } from "react";
import { api } from "../services/api";
function usePlatformStats() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/stats");
      setStats(res.data);
    } catch {
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);
  return { stats, loading, refresh };
}
export {
  usePlatformStats
};
