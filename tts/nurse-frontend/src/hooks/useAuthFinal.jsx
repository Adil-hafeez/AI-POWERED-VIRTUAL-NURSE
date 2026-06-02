// useAuthFinal.jsx
import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AuthContext = createContext();

// Simple cookie management
const cookieManager = {
  set: (key, value, days = 7) => {
    const expires = new Date();
    expires.setTime(expires.getTime() + (days * 24 * 60 * 60 * 1000));
    document.cookie = `${key}=${encodeURIComponent(value)};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
  },
  get: (key) => {
    const nameEQ = key + "=";
    const ca = document.cookie.split(';');
    for (let i = 0; i < ca.length; i++) {
      let c = ca[i];
      while (c.charAt(0) === ' ') c = c.substring(1, c.length);
      if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length, c.length));
    }
    return null;
  },
  remove: (key) => {
    document.cookie = `${key}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
  }
};

// Enhanced storage manager with multiple fallbacks
const storage = {
  set: (key, value) => {
    try {
      // Try cookie first (most persistent across sessions)
      cookieManager.set(key, value, 30); // Extended to 30 days
      
      // Fallback to localStorage
      try { 
        localStorage.setItem(key, value); 
        console.log(`✅ Stored ${key} in localStorage`);
      } catch (e) { 
        console.warn('localStorage failed:', e); 
      }
      
      // Fallback to sessionStorage
      try { 
        sessionStorage.setItem(key, value); 
        console.log(`✅ Stored ${key} in sessionStorage`);
      } catch (e) { 
        console.warn('sessionStorage failed:', e); 
      }
      
      return true;
    } catch (error) {
      console.error('Storage set error:', error);
      return false;
    }
  },
  get: (key) => {
    try {
      // Try cookie first
      let value = cookieManager.get(key);
      if (value) {
        console.log(`✅ Retrieved ${key} from cookie`);
        return value;
      }
      
      // Fallback to localStorage
      try { 
        value = localStorage.getItem(key); 
        if (value) {
          console.log(`✅ Retrieved ${key} from localStorage`);
          // Migrate to cookie for better persistence
          cookieManager.set(key, value, 30);
          return value;
        }
      } catch (e) { 
        console.warn('localStorage read failed:', e); 
      }
      
      // Fallback to sessionStorage
      try { 
        value = sessionStorage.getItem(key); 
        if (value) {
          console.log(`✅ Retrieved ${key} from sessionStorage`);
          // Migrate to cookie for better persistence
          cookieManager.set(key, value, 30);
          return value;
        }
      } catch (e) { 
        console.warn('sessionStorage read failed:', e); 
      }
      
      console.log(`❌ ${key} not found in any storage`);
      return null;
    } catch (error) {
      console.error('Storage get error:', error);
      return null;
    }
  },
  remove: (key) => {
    try {
      cookieManager.remove(key);
      try { localStorage.removeItem(key); } catch (e) { console.warn('localStorage remove failed:', e); }
      try { sessionStorage.removeItem(key); } catch (e) { console.warn('sessionStorage remove failed:', e); }
      console.log(`✅ Removed ${key} from all storage`);
    } catch (error) {
      console.error('Storage remove error:', error);
    }
  }
};

export const AuthProvider = ({ children }) => {
  const [state, setState] = useState({
    isAuthenticated: false,
    user: null,
    loading: true
  });

  const setAuthState = useCallback((newState) => {
    setState(prev => ({ ...prev, ...newState }));
  }, []);

  useEffect(() => {
    const initAuth = () => {
      try {
        const authStatus = storage.get('nurseAuth');
        const userData = storage.get('nurseUser');
        
        if (authStatus === 'true' && userData) {
          setAuthState({
            isAuthenticated: true,
            user: JSON.parse(userData),
            loading: false
          });
        } else {
          setAuthState({ isAuthenticated: false, user: null, loading: false });
        }
      } catch (error) {
        console.error('Auth init error:', error);
        setAuthState({ isAuthenticated: false, user: null, loading: false });
      }
    };

    initAuth();
  }, [setAuthState]);

  const login = useCallback(async (credentials) => {
    try {
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const userData = {
        id: Date.now(),
        username: credentials.username,
        name: credentials.username.charAt(0).toUpperCase() + credentials.username.slice(1),
        role: 'nurse',
        loginTime: new Date().toISOString()
      };

      storage.set('nurseAuth', 'true');
      storage.set('nurseUser', JSON.stringify(userData));

      setAuthState({
        isAuthenticated: true,
        user: userData,
        loading: false
      });

      return { success: true, user: userData };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  }, [setAuthState]);

  const logout = useCallback(() => {
    storage.remove('nurseAuth');
    storage.remove('nurseUser');
    setAuthState({ isAuthenticated: false, user: null, loading: false });
  }, [setAuthState]);

  return (
    <AuthContext.Provider value={{ ...state, login, logout }}>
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