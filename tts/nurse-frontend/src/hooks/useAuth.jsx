import { createContext, useContext, useEffect, useState } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Check for existing session on mount
  useEffect(() => {
    const checkAuthStatus = () => {
      console.log('🔍 Checking authentication status...');
      
      try {
        // Check if localStorage is available
        if (typeof window === 'undefined' || !window.localStorage) {
          console.log('❌ localStorage not available');
          setLoading(false);
          return;
        }

        const storedAuth = localStorage.getItem('nurseAuth');
        const storedUser = localStorage.getItem('nurseUser');
        
        console.log('📝 Stored auth data:', { storedAuth, storedUser: !!storedUser });
        
        if (storedAuth === 'true' && storedUser) {
          const userData = JSON.parse(storedUser);
          console.log('✅ User data found:', userData);
          
          // Validate user data structure
          if (userData && userData.username) {
            setIsAuthenticated(true);
            setUser(userData);
            console.log('🎉 Authentication restored successfully');
          } else {
            console.log('❌ Invalid user data structure');
            localStorage.removeItem('nurseAuth');
            localStorage.removeItem('nurseUser');
          }
        } else {
          console.log('🔓 No valid session found');
        }
      } catch (error) {
        console.error('❌ Error checking auth status:', error);
        // Clear any corrupted data
        try {
          localStorage.removeItem('nurseAuth');
          localStorage.removeItem('nurseUser');
        } catch (clearError) {
          console.error('❌ Error clearing corrupted data:', clearError);
        }
      } finally {
        setLoading(false);
        console.log('🏁 Auth check completed');
      }
    };

    // Small delay to ensure localStorage is ready
    const timer = setTimeout(checkAuthStatus, 100);
    
    return () => clearTimeout(timer);
  }, []);

  const login = async (credentials) => {
    try {
      // For demo purposes, accept any non-empty credentials
      // In production, this would be an API call to your backend
      if (!credentials.username || !credentials.password) {
        throw new Error('Username and password are required');
      }

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Create user object (in production, this would come from your API)
      const userData = {
        id: 1,
        username: credentials.username,
        name: credentials.username.charAt(0).toUpperCase() + credentials.username.slice(1),
        role: 'nurse',
        loginTime: new Date().toISOString()
      };

      // Store authentication state
      console.log('💾 Storing authentication data...');
      localStorage.setItem('nurseAuth', 'true');
      localStorage.setItem('nurseUser', JSON.stringify(userData));
      
      // Verify storage
      const verifyAuth = localStorage.getItem('nurseAuth');
      const verifyUser = localStorage.getItem('nurseUser');
      console.log('✅ Verification:', { auth: verifyAuth, user: !!verifyUser });
      
      setIsAuthenticated(true);
      setUser(userData);
      
      return { success: true, user: userData };
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = () => {
    // Clear authentication state
    localStorage.removeItem('nurseAuth');
    localStorage.removeItem('nurseUser');
    
    setIsAuthenticated(false);
    setUser(null);
  };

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
