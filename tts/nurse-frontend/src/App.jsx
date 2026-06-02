// src/App.jsx
import { useAuth } from './hooks/useAuthFinal';
import Login from './components/Login';
import Register from './components/Register';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import ARInterface from './components/ARInterface';

function App() {
  const { isAuthenticated, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  return (
    <Router>
      <Routes>
        <Route 
          path="/ar-interface" 
          element={isAuthenticated ? <ARInterface /> : <Navigate to="/login" />} 
        />
        <Route 
          path="/login" 
          element={!isAuthenticated ? <Login /> : <Navigate to="/ar-interface" />} 
        />
        <Route 
          path="/register" 
          element={!isAuthenticated ? <Register /> : <Navigate to="/ar-interface" />} 
        />
        <Route 
          path="/" 
          element={
            isAuthenticated ? 
              <Navigate to="/ar-interface" /> : 
              <Navigate to="/login" />
          } 
        />
      </Routes>
    </Router>
  );
}

export default App;