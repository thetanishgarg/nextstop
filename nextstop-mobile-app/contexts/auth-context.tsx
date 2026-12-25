import React, { createContext, useContext, useState, useEffect } from "react";
import { setAuthToken, clearAuthToken, login as apiLogin, USE_MOCK_DATA, getAuthToken } from "@/lib/api-client";

interface User {
  user_id: string;
  mobile: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthReady: boolean; // True when auth initialization is complete
  isLoggedIn: boolean;
  login: (mobile: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  // Auto-login with demo user on app start
  useEffect(() => {
    const initAuth = async () => {
      console.log('[Auth] Starting auto-login...');
      
      try {
        // Check if already have a token
        const existingToken = getAuthToken();
        if (existingToken) {
          console.log('[Auth] Existing token found');
          setIsAuthReady(true);
          setIsLoading(false);
          return;
        }

        // Auto-login with demo user for seamless experience
        if (USE_MOCK_DATA) {
          const userId = `user_demo_${Date.now()}`;
          const token = `APP_${userId}_${Date.now()}`;
          setUser({ user_id: userId, mobile: '9876543210' });
          setAuthToken(token);
          console.log('[Auth] Mock login successful');
        } else {
          // Auto-login with demo mobile number
          console.log('[Auth] Calling API login...');
          const response = await apiLogin('9876543210');
          setUser({
            user_id: response.user_id,
            mobile: response.mobile,
          });
          console.log('[Auth] API login successful, token set');
        }
        setIsAuthReady(true);
      } catch (error) {
        console.error('[Auth] Auto-login error:', error);
        // Still mark as ready so app can proceed (user will see login prompt)
        setIsAuthReady(true);
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (mobile: string) => {
    setIsLoading(true);
    try {
      if (USE_MOCK_DATA) {
        // Mock mode - generate fake user
        const userId = `user_${mobile.slice(-4)}_${Date.now()}`;
        const token = `APP_${userId}_${Date.now()}`;

        setUser({
          user_id: userId,
          mobile: mobile,
        });
        setAuthToken(token);
      } else {
        // Real API mode
        const response = await apiLogin(mobile);
        
        setUser({
          user_id: response.user_id,
          mobile: response.mobile,
        });
        // Token is set inside apiLogin
      }
      setIsAuthReady(true);
    } catch (error) {
      console.error("Login error:", error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    clearAuthToken();
    setIsAuthReady(false);
  };

  const isLoggedIn = !!user || !!getAuthToken();

  return (
    <AuthContext.Provider value={{ user, isLoading, isAuthReady, isLoggedIn, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
