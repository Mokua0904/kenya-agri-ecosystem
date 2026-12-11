import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, UserRole } from '../types';
import { authApi } from '../utils/api';
import {
  mockSendOtp,
  mockVerifyOtp,
  mockGetProfile,
  mockUpdateProfile,
} from '../utils/mockAuth';

// ─── Toggle: set VITE_MOCK_AUTH=false in .env to use real FastAPI backend ───
const IS_MOCK = import.meta.env.VITE_MOCK_AUTH !== 'false';
const BASE_URL = import.meta.env.VITE_API_URL || 'https://kenya-agri-ecosystem.onrender.com';
const API_URL = BASE_URL.endsWith('/api') ? BASE_URL : `${BASE_URL}/api`;

// Maps backend enums back to frontend lowercase roles
const mapBackendRole = (backendRole: string): UserRole => {
  const role = backendRole.toLowerCase();
  if (role === 'vendor') return 'seller';
  if (role === 'importer') return 'importer';
  if (role === 'farmer') return 'farmer';
  return 'buyer';
};

export interface AuthContextType {
  user: User | null;
  token: string | null;
  role: UserRole | null;
  loading: boolean;
  isAuthenticated: boolean;
  sendOtp: (phone: string) => Promise<void>;
  verifyOtp: (phone: string, otp: string, backendRole: string) => Promise<{ isNewUser: boolean; actualRole: UserRole }>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  refreshProfile: () => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('km_token'));
  const [loading, setLoading] = useState(true);

  // ── Rehydrate user from token on mount ──────────────────────────────────
  useEffect(() => {
    const rehydrate = async () => {
      if (!token) { setLoading(false); return; }

      try {
        if (IS_MOCK) {
          const u = mockGetProfile(token);
          if (u) setUser(u); else _clearToken();
        } else {
          const res = await fetch(`${API_URL}/user/profile`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (res.ok) {
            const data = await res.json();
            if (data && data.role) {
              data.role = mapBackendRole(data.role);
            }
            setUser(data);
            localStorage.setItem('km_user', JSON.stringify(data));
          } else if (res.status === 401) {
            _clearToken(); // Token expired
          } else {
            // Transient server error — keep user logged in via cache
            const cached = localStorage.getItem('km_user');
            if (cached) {
              try { setUser(JSON.parse(cached)); } catch { _clearToken(); }
            } else {
              _clearToken();
            }
          }
        }
      } catch {
        // Network error (offline) — use cached user
        const cached = localStorage.getItem('km_user');
        if (cached) {
          try { setUser(JSON.parse(cached)); } catch { _clearToken(); }
        } else {
          _clearToken();
        }
      } finally {
        setLoading(false);
      }
    };
    rehydrate();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const _saveToken = (t: string) => {
    setToken(t);
    localStorage.setItem('km_token', t);
  };

  const _saveUser = (u: User) => {
    setUser(u);
    localStorage.setItem('km_user', JSON.stringify(u));
  };

  const _clearToken = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('km_token');
    localStorage.removeItem('km_user');
  };

  // ── sendOtp ──────────────────────────────────────────────────────────────
  const sendOtp = async (phone: string): Promise<void> => {
    if (IS_MOCK) {
      mockSendOtp(phone);
      return;
    }
    await authApi.sendOtp(phone);
  };

  // ── verifyOtp ────────────────────────────────────────────────────────────
  const verifyOtp = async (
    phone: string,
    otp: string,
    backendRole: string
  ): Promise<{ isNewUser: boolean; actualRole: UserRole }> => {
    if (IS_MOCK) {
      // If using mock auth, map the uppercase backend role back to frontend role
      const frontendRole = mapBackendRole(backendRole);
      const { token: t, isNewUser, user: u } = mockVerifyOtp(phone, otp, frontendRole);
      _saveToken(t);
      _saveUser(u);
      return { isNewUser, actualRole: u.role };
    }

    // Call the centralized API
    const data = await authApi.verifyOtp(phone, otp, undefined, backendRole);
    _saveToken(data.access_token);

    // Map backend role (e.g. 'VENDOR') to frontend role (e.g. 'seller')
    const actualRole = mapBackendRole(data.role);

    // Build minimal user to immediately authenticate
    const minimalUser: User = {
      user_id: data.user_id,
      full_name: data.full_name || 'New Farmer',
      phone_number: phone,
      role: actualRole,
      is_verified: true,
      created_at: new Date().toISOString(),
    };
    _saveUser(minimalUser);

    // Enrich with full profile (non-blocking)
    try {
      const profileRes = await fetch(`${API_URL}/user/profile`, {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });
      if (profileRes.ok) {
        const profileData = await profileRes.json();
        if (profileData && profileData.role) {
          profileData.role = mapBackendRole(profileData.role);
        }
        _saveUser(profileData);
      }
    } catch {
      // Keep minimal user if profile fetch fails
    }

    return { isNewUser: data.is_new_user ?? false, actualRole };
  };

  // ── updateProfile ────────────────────────────────────────────────────────
  const updateProfile = async (data: Partial<User>): Promise<void> => {
    if (!token) throw new Error('Not authenticated');

    if (IS_MOCK) {
      const updated = mockUpdateProfile(token, data);
      _saveUser(updated);
      return;
    }

    const res = await fetch(`${API_URL}/user/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Profile update failed');
    
    const updatedUser = await res.json();
    if (updatedUser && updatedUser.role) {
      updatedUser.role = mapBackendRole(updatedUser.role);
    }
    _saveUser(updatedUser);
  };

  // ── refreshProfile ───────────────────────────────────────────────────────
  const refreshProfile = async (): Promise<void> => {
    const currentToken = localStorage.getItem('km_token');
    if (!currentToken) return;
    try {
      const res = await fetch(`${API_URL}/user/profile`, {
        headers: { Authorization: `Bearer ${currentToken}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.role) {
          data.role = mapBackendRole(data.role);
        }
        _saveUser(data);
      }
    } catch {
      // Silently ignore
    }
  };

  // ── logout ────────────────────────────────────────────────────────────────
  const logout = () => _clearToken();

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role ?? null,
        loading,
        isAuthenticated: !!user,
        sendOtp,
        verifyOtp,
        updateProfile,
        refreshProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
};