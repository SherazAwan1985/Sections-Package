import React, { createContext, useContext, useState, useEffect } from 'react';
import { useAppBridge } from '@shopify/app-bridge-react';
import { authenticatedFetch } from '@shopify/app-bridge-utils';
import toast from 'react-hot-toast';

interface User {
  id: string;
  shopDomain: string;
  shopName: string;
  email: string;
  plan: string;
  subscription: {
    status: string;
    trialEndsAt: string;
    billingCycle: string;
  };
  settings: {
    autoUpdate: boolean;
    notifications: boolean;
    theme: string;
  };
  installedAt: string;
  lastActiveAt: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  refetchUser: () => Promise<void>;
  updateSettings: (settings: Partial<User['settings']>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuthContext = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: React.ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const app = useAppBridge();

  const fetchUser = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const fetch = authenticatedFetch(app);
      const response = await fetch('/api/auth/me');
      
      if (!response.ok) {
        throw new Error(`Authentication failed: ${response.status}`);
      }
      
      const data = await response.json();
      
      if (data.success) {
        setUser(data.shop);
      } else {
        throw new Error(data.error || 'Failed to fetch user data');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      console.error('Auth error:', err);
    } finally {
      setLoading(false);
    }
  };

  const refetchUser = async () => {
    await fetchUser();
  };

  const updateSettings = async (newSettings: Partial<User['settings']>) => {
    try {
      const fetch = authenticatedFetch(app);
      const response = await fetch('/api/auth/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newSettings),
      });

      if (!response.ok) {
        throw new Error('Failed to update settings');
      }

      const data = await response.json();
      
      if (data.success && user) {
        setUser({
          ...user,
          settings: { ...user.settings, ...newSettings }
        });
        toast.success('Settings updated successfully');
      } else {
        throw new Error(data.error || 'Failed to update settings');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update settings';
      toast.error(errorMessage);
      throw err;
    }
  };

  useEffect(() => {
    fetchUser();
  }, []);

  const value: AuthContextType = {
    user,
    loading,
    error,
    refetchUser,
    updateSettings,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
