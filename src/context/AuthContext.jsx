import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import { authApi } from "@/api/authApi";
import { LoadingScreen } from '@/components/LoadingScreen';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

const loadCurrentUser = useCallback(async () => {
  const publicRoutes = ['/login', '/register', '/forgot-password', '/signup', '/reset-password', '/help'];

  // ✅ Fix: Use startsWith() to match routes with parameters
  // '/' must be exact-matched — startsWith('/') would match every path
  const isPublicRoute =
    window.location.pathname === '/' ||
    publicRoutes.some(route =>
      window.location.pathname.startsWith(route)
    );
  
  if (isPublicRoute) {
    setLoading(false);
    return;
  }
  
  try {
    const res = await authApi.getMe();
    const apiUser = res.data?.user || res.user || res.data || res;

    if (res.data?.token || res.token) {
      localStorage.setItem('authToken', res.data?.token || res.token);
    }
    
    if (!apiUser || !apiUser.email) {
      throw new Error('Invalid user data received');
    }
    
    const normalizedUser = {
      ...apiUser,
      role: apiUser.role,
    };
    
    setUser(normalizedUser);
  } catch (err) {
    if (import.meta.env.DEV) {
      console.error('loadCurrentUser error:', err);
    }
    
    localStorage.removeItem('authToken');
    setUser(null);
  } finally {
    setLoading(false);
  }
}, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  const login = useCallback(async (credentials) => {
    const res = await authApi.login(credentials);

    const userData = res.data?.user || res.user;
    const token = res.data?.token || res.token;
    if (token) localStorage.setItem('authToken', token);

    if (!userData) {
      throw new Error('No user data received');
    }

    // The login response returns a slimmer user object than /auth/me
    // (no groups, permissions, or full organization). Fetch /me so the
    // user shape is identical to a fresh page load — otherwise components
    // expecting those fields can crash on first render after login.
    let fullUserData = userData;
    try {
      const meRes = await authApi.getMe();
      fullUserData = meRes.data?.user || meRes.user || meRes.data || userData;
    } catch {
      // Fall back to the login response user if /me fails
    }

    // Auth is handled via httpOnly cookie set by the server
    const normalizedUser = {
      ...fullUserData,
      role: fullUserData.role,
    };
    setUser(normalizedUser);

    return normalizedUser;
  }, []);

  const register = useCallback(async (data) => {
    const res = await authApi.register(data);

    const userData = res.data?.user || res.user;
    const token = res.data?.token || res.token;
    if (token) localStorage.setItem('authToken', token);

    if (!userData) {
      throw new Error('No user data received');
    }

    let fullUserData = userData;
    try {
      const meRes = await authApi.getMe();
      fullUserData = meRes.data?.user || meRes.user || meRes.data || userData;
    } catch {
      // Fall back to the register response user if /me fails
    }

    const normalizedUser = {
      ...fullUserData,
      role: fullUserData.role,
    };
    setUser(normalizedUser);

    return normalizedUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch (error) {
      if (import.meta.env.DEV) {
        console.error('Logout error:', error);
      }
    } finally {
      localStorage.removeItem('authToken');
      setUser(null);
    }
  }, []);

  const hasPermission = useCallback((permission) => {
    if (!user?.role) return false;
    if (user.role === "SuperAdmin") return true;

    const permissions = {
      Admin: ["manage_users", "manage_groups", "assign_tasks", "view_team", "create_events", "mass_ops"],
      Staff: ["view_tasks", "update_own_tasks", "accept_decline_tasks", "create_personal_tasks", "create_personal_events"],
      Unassigned: ["view_only"],
    };

    return permissions[user.role]?.includes(permission) ?? false;
  }, [user]);

  const value = useMemo(() => ({
    user,
    setUser,
    loading,
    login,
    register,
    logout,
    refreshUser: loadCurrentUser,
    hasPermission,
  }), [user, loading, login, register, logout, loadCurrentUser, hasPermission]);

  return (
    <AuthContext.Provider value={value}>
      {loading ? <LoadingScreen /> : children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
