import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const AuthContext = createContext();

// Safe localStorage wrapper
const safeLocalStorage = {
  getItem: (key) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch (error) {
      console.error('localStorage getItem error:', error);
    }
    return null;
  },
  
  setItem: (key, value) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
        return true;
      }
    } catch (error) {
      console.error('localStorage setItem error:', error);
    }
    return false;
  },
  
  removeItem: (key) => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
        return true;
      }
    } catch (error) {
      console.error('localStorage removeItem error:', error);
    }
    return false;
  }
};

export const AuthProvider = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isClient, setIsClient] = useState(false);

  // Set client-side flag
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Check for existing session on mount and when client-side is ready
  useEffect(() => {
    if (!isClient) return;

    const checkAuthStatus = () => {
      console.log('🔍 Checking authentication status...');
      
      try {
        const storedAuth = safeLocalStorage.getItem('nurseAuth');
        const storedUser = safeLocalStorage.getItem('nurseUser');
        
        console.log('📝 Stored auth data:', { 
          storedAuth, 
          hasStoredUser: !!storedUser,
          localStorageAvailable: typeof window !== 'undefined' && !!window.localStorage
        });
        
        if (storedAuth === 'true' && storedUser) {
          try {
            const userData = JSON.parse(storedUser);
            console.log('✅ Parsed user data:', userData);
            
            // Validate user data structure
            if (userData && userData.username && userData.id) {
              console.log('🎉 Authentication restored successfully');
              setIsAuthenticated(true);
              setUser(userData);
            } else {
              console.log('❌ Invalid user data structure');
              safeLocalStorage.removeItem('nurseAuth');
              safeLocalStorage.removeItem('nurseUser');
            }
          } catch (parseError) {
            console.error('❌ Error parsing user data:', parseError);
            safeLocalStorage.removeItem('nurseAuth');
            safeLocalStorage.removeItem('nurseUser');
          }
        } else {
          console.log('🔓 No valid session found');
        }
      } catch (error) {
        console.error('❌ Error checking auth status:', error);
        // Clear any corrupted data
        safeLocalStorage.removeItem('nurseAuth');
        safeLocalStorage.removeItem('nurseUser');
      } finally {
        setLoading(false);
        console.log('🏁 Auth check completed');
      }
    };

    // Check immediately when client-side is ready
    checkAuthStatus();
  }, [isClient]);

  const login = useCallback(async (credentials) => {
    try {
      console.log('🔐 Starting login process...');
      
      // For demo purposes, accept any non-empty credentials
      if (!credentials.username || !credentials.password) {
        throw new Error('Username and password are required');
      }

      // Simulate API call delay
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Create user object
      const userData = {
        id: Date.now(), // Use timestamp for unique ID
        username: credentials.username,
        name: credentials.username.charAt(0).toUpperCase() + credentials.username.slice(1),
        role: 'nurse',
        loginTime: new Date().toISOString()
      };

      console.log('👤 Created user data:', userData);

      // Store authentication state with verification
      const authStored = safeLocalStorage.setItem('nurseAuth', 'true');
      const userStored = safeLocalStorage.setItem('nurseUser', JSON.stringify(userData));
      
      console.log('💾 Storage results:', { authStored, userStored });
      
      // Verify storage immediately
      const verifyAuth = safeLocalStorage.getItem('nurseAuth');
      const verifyUser = safeLocalStorage.getItem('nurseUser');
      
      console.log('✅ Verification:', { 
        verifyAuth, 
        hasVerifyUser: !!verifyUser,
        verifyUserData: verifyUser ? JSON.parse(verifyUser) : null
      });
      
      if (authStored && userStored && verifyAuth === 'true' && verifyUser) {
        setIsAuthenticated(true);
        setUser(userData);
        console.log('🎉 Login successful and data stored');
        return { success: true, user: userData };
      } else {
        throw new Error('Failed to store authentication data');
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    console.log('🚪 Starting logout process...');
    
    // Clear authentication state
    const authRemoved = safeLocalStorage.removeItem('nurseAuth');
    const userRemoved = safeLocalStorage.removeItem('nurseUser');
    
    console.log('🗑️ Cleanup results:', { authRemoved, userRemoved });
    
    // Verify cleanup
    const verifyAuth = safeLocalStorage.getItem('nurseAuth');
    const verifyUser = safeLocalStorage.getItem('nurseUser');
    
    console.log('✅ Cleanup verification:', { 
      verifyAuth, 
      verifyUser 
    });
    
    setIsAuthenticated(false);
    setUser(null);
    
    console.log('🎉 Logout completed');
  }, []);

  const value = {
    isAuthenticated,
    user,
    loading,
    isClient,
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
