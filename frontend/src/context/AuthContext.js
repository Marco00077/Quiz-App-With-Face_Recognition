import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const verifyAuth = useCallback(async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('No token found');
      }

      const response = await axios.get('http://localhost:5000/api/auth/verify', {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!response.data.valid) {
        throw new Error('Invalid token');
      }

      const userData = localStorage.getItem('user');
      if (!userData) {
        throw new Error('No user data found');
      }

      return JSON.parse(userData);
    } catch (error) {
      console.error('Auth verification failed:', error);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('lastAuthTime');
      return null;
    }
  }, []);

  // Clear any stale auth data on mount
  useEffect(() => {
    const clearStaleAuth = () => {
      const lastAuthTime = localStorage.getItem('lastAuthTime');
      if (lastAuthTime) {
        const now = new Date().getTime();
        const timeDiff = now - parseInt(lastAuthTime);
        // Clear if last auth was more than 24 hours ago
        if (timeDiff > 24 * 60 * 60 * 1000) {
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          localStorage.removeItem('lastAuthTime');
          setUser(null);
        }
      }
    };
    clearStaleAuth();
  }, []);

  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Set up axios interceptor for adding token to requests
        const interceptor = axios.interceptors.request.use(
          (config) => {
            const token = localStorage.getItem('token');
            if (token) {
              config.headers.Authorization = `Bearer ${token}`;
            }
            return config;
          },
          (error) => {
            return Promise.reject(error);
          }
        );

        // Verify authentication immediately
        const verifiedUser = await verifyAuth();
        setUser(verifiedUser);

        // Set up periodic auth check
        const authCheckInterval = setInterval(async () => {
          const currentUser = await verifyAuth();
          setUser(currentUser);
        }, 5 * 60 * 1000); // Check every 5 minutes

        // Cleanup interceptor and interval on unmount
        return () => {
          axios.interceptors.request.eject(interceptor);
          clearInterval(authCheckInterval);
        };
      } catch (error) {
        console.error('Initialization error:', error);
        // Clear storage on initialization error
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('lastAuthTime');
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, [verifyAuth]);

  const login = (data) => {
    if (data.token && data.user) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('lastAuthTime', new Date().getTime().toString());
      setUser(data.user);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('lastAuthTime');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}; 