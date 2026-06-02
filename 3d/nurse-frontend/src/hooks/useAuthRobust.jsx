import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AuthContext = createContext();

// Cookie utilities
const cookieUtils = {
  setCookie: (name, value, days = 7) => {
    try {
      const expires = new Date();
      expires.setTime(expires.getTime() + (days * 24 * 60 * 60 * 1000));
      document.cookie = `${name}=${encodeURIComponent(value)};expires=${expires.toUTCString()};path=/;SameSite=Lax`;
      return true;
    } catch (error) {
      console.error('Cookie set error:', error);
      return false;
    }
  },

  getCookie: (name) => {
    try {
      const nameEQ = name + "=";
      const ca = document.cookie.split(';');
      for (let i = 0; i < ca.length; i++) {
        let c = ca[i];
        while (c.charAt(0) === ' ') c = c.substring(1, c.length);
        if (c.indexOf(nameEQ) === 0) return decodeURIComponent(c.substring(nameEQ.length, c.length));
      }
      return null;
    } catch (error) {
      console.error('Cookie get error:', error);
      return null;
    }
  },

  deleteCookie: (name) => {
    try {
      document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;SameSite=Lax`;
      return true;
    } catch (error) {
      console.error('Cookie delete error:', error);
      return false;
    }
  }
};

// Multi-layer storage system
const multiStorage = {
  set: (key, value) => {
    console.log('💾 MULTI-STORAGE: Setting', key);
    
    // Try cookies first (most reliable)
    const cookieSuccess = cookieUtils.setCookie(key, value, 7);
    console.log('🍪 Cookie result:', cookieSuccess);
    
    // Backup to localStorage
    let localSuccess = false;
    try {
      localStorage.setItem(key, value);
      localSuccess = true;
    } catch (error) {
      console.error('localStorage error:', error);
    }
    console.log('💾 LocalStorage result:', localSuccess);
    
    // Backup to sessionStorage
    let sessionSuccess = false;
    try {
      sessionStorage.setItem(key, value);
      sessionSuccess = true;
    } catch (error) {
      console.error('sessionStorage error:', error);
    }
    console.log('📋 SessionStorage result:', sessionSuccess);
    
    return cookieSuccess || localSuccess || sessionSuccess;
  },

  get: (key) => {
    console.log('🔍 MULTI-STORAGE: Getting', key);
    
    // Try cookies first
    let value = cookieUtils.getCookie(key);
    if (value) {
      console.log('🍪 Found in cookies:', value);
      return value;
    }
    
    // Try localStorage
    try {
      value = localStorage.getItem(key);
      if (value) {
        console.log('💾 Found in localStorage:', value);
        return value;
      }
    } catch (error) {
      console.error('localStorage get error:', error);
    }
    
    // Try sessionStorage
    try {
      value = sessionStorage.getItem(key);
      if (value) {
        console.log('📋 Found in sessionStorage:', value);
        return value;
      }
    } catch (error) {
      console.error('sessionStorage get error:', error);
    }
    
    console.log('❌ Not found in any storage');
    return null;
  },

  remove: (key) => {
    console.log('🗑️ MULTI-STORAGE: Removing', key);
    
    const cookieResult = cookieUtils.deleteCookie(key);
    let localResult = false;
    let sessionResult = false;
    
    try {
      localStorage.removeItem(key);
      localResult = true;
    } catch (error) {
      console.error('localStorage remove error:', error);
    }
    
    try {
      sessionStorage.removeItem(key);
      sessionResult = true;
    } catch (error) {
      console.error('sessionStorage remove error:', error);
    }
    
    console.log('🗑️ Cleanup results:', { cookieResult, localResult, sessionResult });
    return cookieResult || localResult || sessionResult;
  }
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);

  // Check for existing session on mount only once
  useEffect(() => {
    // Prevent multiple auth checks
    if (authChecked) {
      console.log('🔒 AUTH ALREADY CHECKED: Skipping re-check');
      return;
    }

    console.log('🚀 ROBUST AUTH: Starting authentication system...');
    
    const checkAuth = () => {
      try {
        const authStatus = multiStorage.get('nurseAuth');
        const userData = multiStorage.get('nurseUser');
        
        console.log('📊 STORAGE CHECK:', { 
          authStatus, 
          hasUserData: !!userData,
          allCookies: document.cookie,
          localStorageKeys: Object.keys(localStorage),
          sessionStorageKeys: Object.keys(sessionStorage)
        });
        
        if (authStatus === 'true' && userData) {
          const parsedUser = JSON.parse(userData);
          console.log('✅ AUTH SUCCESS: User session restored', parsedUser);
          setIsAuthenticated(true);
          setUser(parsedUser);
          
          // Sync data across all storage methods only once
          multiStorage.set('nurseAuth', 'true');
          multiStorage.set('nurseUser', JSON.stringify(parsedUser));
        } else {
          console.log('❌ AUTH FAIL: No valid session found');
        }
      } catch (error) {
        console.error('💥 AUTH ERROR:', error);
        multiStorage.remove('nurseAuth');
        multiStorage.remove('nurseUser');
      } finally {
        setLoading(false);
        setAuthChecked(true);
        console.log('🏁 AUTH COMPLETE: Authentication check finished');
      }
    };

    // Check immediately and only once
    checkAuth();
  }, [authChecked]);

  const login = useCallback(async (credentials) => {
    try {
      console.log('🔐 LOGIN: Starting robust login process...');
      
      if (!credentials.username || !credentials.password) {
        throw new Error('Username and password are required');
      }

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 500));

      const userData = {
        id: Date.now(),
        username: credentials.username,
        name: credentials.username.charAt(0).toUpperCase() + credentials.username.slice(1),
        role: 'nurse',
        loginTime: new Date().toISOString()
      };

      console.log('👤 USER CREATED:', userData);

      // Store in all storage methods
      const authStored = multiStorage.set('nurseAuth', 'true');
      const userStored = multiStorage.set('nurseUser', JSON.stringify(userData));
      
      console.log('💾 MULTI-STORAGE RESULTS:', { authStored, userStored });
      
      // Verify storage across all methods
      const verifyAuth = multiStorage.get('nurseAuth');
      const verifyUser = multiStorage.get('nurseUser');
      
      console.log('✅ VERIFICATION:', { 
        verifyAuth, 
        hasVerifyUser: !!verifyUser,
        verifyData: verifyUser ? JSON.parse(verifyUser) : null
      });
      
      if (authStored && userStored && verifyAuth === 'true' && verifyUser) {
        setIsAuthenticated(true);
        setUser(userData);
        console.log('🎉 LOGIN SUCCESS: User logged in with multi-storage');
        return { success: true, user: userData };
      } else {
        throw new Error('Failed to store authentication data in any storage method');
      }
    } catch (error) {
      console.error('❌ LOGIN ERROR:', error);
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    console.log('🚪 LOGOUT: Starting robust logout process...');
    
    multiStorage.remove('nurseAuth');
    multiStorage.remove('nurseUser');
    
    // Verify cleanup
    const checkAuth = multiStorage.get('nurseAuth');
    const checkUser = multiStorage.get('nurseUser');
    
    console.log('🗑️ CLEANUP VERIFICATION:', { checkAuth, checkUser });
    
    setIsAuthenticated(false);
    setUser(null);
    
    console.log('✅ LOGOUT COMPLETE');
  }, []);

  const value = {
    isAuthenticated,
    user,
    loading,
    login,
    logout
  };

  return (
    <AuthContext.Provider value={value}>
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
