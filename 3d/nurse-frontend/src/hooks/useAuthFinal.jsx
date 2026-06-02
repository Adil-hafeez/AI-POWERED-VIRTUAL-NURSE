import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AuthContext = createContext();

// Multi-storage persistence layer
const storage = {
  // Try localStorage first, fallback to sessionStorage
  setItem: (key, value) => {
    try {
      localStorage.setItem(key, value);
      sessionStorage.setItem(key, value); // Backup
      return true;
    } catch (error) {
      console.error('localStorage error, trying sessionStorage:', error);
      try {
        sessionStorage.setItem(key, value);
        return true;
      } catch (sessionError) {
        console.error('sessionStorage error:', sessionError);
        return false;
      }
    }
  },

  getItem: (key) => {
    try {
      // Try localStorage first
      let value = localStorage.getItem(key);
      if (value) return value;
      
      // Fallback to sessionStorage
      value = sessionStorage.getItem(key);
      return value;
    } catch (error) {
      console.error('Storage getItem error:', error);
      return null;
    }
  },

  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error('Storage removeItem error:', error);
      return false;
    }
  }
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    console.log('🚀 AUTH: Starting authentication system...');
    
    const checkAuth = () => {
      try {
        const authStatus = storage.getItem('nurseAuth');
        const userData = storage.getItem('nurseUser');
        
        console.log('📊 STORAGE CHECK:', { 
          authStatus, 
          hasUserData: !!userData,
          localStorageKeys: Object.keys(localStorage),
          sessionStorageKeys: Object.keys(sessionStorage)
        });
        
        if (authStatus === 'true' && userData) {
          const parsedUser = JSON.parse(userData);
          console.log('✅ AUTH SUCCESS: User session restored', parsedUser);
          setIsAuthenticated(true);
          setUser(parsedUser);
        } else {
          console.log('❌ AUTH FAIL: No valid session found');
        }
      } catch (error) {
        console.error('💥 AUTH ERROR:', error);
        storage.removeItem('nurseAuth');
        storage.removeItem('nurseUser');
      } finally {
        setLoading(false);
        console.log('🏁 AUTH COMPLETE: Authentication check finished');
      }
    };

    // Check immediately
    checkAuth();
  }, []);

  const login = useCallback(async (credentials) => {
    try {
      console.log('🔐 LOGIN: Starting login process...');
      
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

      // Store in both localStorage and sessionStorage
      const authStored = storage.setItem('nurseAuth', 'true');
      const userStored = storage.setItem('nurseUser', JSON.stringify(userData));
      
      console.log('💾 STORAGE RESULTS:', { authStored, userStored });
      
      // Verify storage
      const verifyAuth = storage.getItem('nurseAuth');
      const verifyUser = storage.getItem('nurseUser');
      
      console.log('✅ VERIFICATION:', { 
        verifyAuth, 
        hasVerifyUser: !!verifyUser,
        verifyData: verifyUser ? JSON.parse(verifyUser) : null
      });
      
      if (authStored && userStored && verifyAuth === 'true' && verifyUser) {
        setIsAuthenticated(true);
        setUser(userData);
        console.log('🎉 LOGIN SUCCESS: User logged in and session stored');
        return { success: true, user: userData };
      } else {
        throw new Error('Failed to store authentication data');
      }
    } catch (error) {
      console.error('❌ LOGIN ERROR:', error);
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    console.log('🚪 LOGOUT: Starting logout process...');
    
    storage.removeItem('nurseAuth');
    storage.removeItem('nurseUser');
    
    // Verify cleanup
    const checkAuth = storage.getItem('nurseAuth');
    const checkUser = storage.getItem('nurseUser');
    
    console.log('🗑️ CLEANUP:', { checkAuth, checkUser });
    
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
