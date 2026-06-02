import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Simple localStorage check
  useEffect(() => {
    console.log('🔍 AUTH INIT: Starting authentication check...');
    
    // Wait a moment for localStorage to be ready
    const timer = setTimeout(() => {
      try {
        // Direct localStorage access
        const authStatus = localStorage.getItem('nurseAuth');
        const userData = localStorage.getItem('nurseUser');
        
        console.log('📊 AUTH DATA:', { 
          authStatus, 
          hasUserData: !!userData,
          localStorageKeys: Object.keys(localStorage)
        });
        
        if (authStatus === 'true' && userData) {
          const parsedUser = JSON.parse(userData);
          console.log('✅ AUTH SUCCESS: Restoring user session', parsedUser);
          setIsAuthenticated(true);
          setUser(parsedUser);
        } else {
          console.log('❌ AUTH FAIL: No valid session found');
        }
      } catch (error) {
        console.error('💥 AUTH ERROR:', error);
        // Clear any corrupted data
        localStorage.removeItem('nurseAuth');
        localStorage.removeItem('nurseUser');
      } finally {
        setLoading(false);
        console.log('🏁 AUTH COMPLETE: Loading finished');
      }
    }, 50); // Very short delay
    
    return () => clearTimeout(timer);
  }, []);

  const login = useCallback(async (credentials) => {
    try {
      console.log('🔐 LOGIN START:', credentials.username);
      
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

      console.log('👤 USER DATA:', userData);

      // Store directly in localStorage
      localStorage.setItem('nurseAuth', 'true');
      localStorage.setItem('nurseUser', JSON.stringify(userData));
      
      // Immediately verify
      const verifyAuth = localStorage.getItem('nurseAuth');
      const verifyUser = localStorage.getItem('nurseUser');
      
      console.log('✅ VERIFY STORAGE:', { 
        verifyAuth, 
        verifyUser: !!verifyUser,
        verifyData: verifyUser ? JSON.parse(verifyUser) : null
      });
      
      setIsAuthenticated(true);
      setUser(userData);
      
      console.log('🎉 LOGIN SUCCESS');
      return { success: true, user: userData };
      
    } catch (error) {
      console.error('❌ LOGIN ERROR:', error);
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    console.log('🚪 LOGOUT START');
    
    localStorage.removeItem('nurseAuth');
    localStorage.removeItem('nurseUser');
    
    // Verify cleanup
    const checkAuth = localStorage.getItem('nurseAuth');
    const checkUser = localStorage.getItem('nurseUser');
    
    console.log('🗑️ CLEANUP VERIFY:', { checkAuth, checkUser });
    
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
