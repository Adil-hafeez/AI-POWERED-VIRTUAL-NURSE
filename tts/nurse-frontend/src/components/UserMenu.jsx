// src/components/UserMenu.jsx
import { useAuth } from '../hooks/useAuthFinal';

export default function UserMenu() {
  const { user, logout } = useAuth();

  return (
    <div className="user-menu">
      <span>Welcome, {user?.name}</span>
      <button onClick={logout}>Logout</button>
    </div>
  );
}