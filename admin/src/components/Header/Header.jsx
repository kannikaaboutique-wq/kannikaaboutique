import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { notifySuccess } from '../../utils/toast';
import './Header.css';

export default function Header({ title, onMenu }) {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    notifySuccess('Logged out successfully');
    navigate('/login');
  };

  return (
    <header className="a-header">
      <div className="a-left">
        <button className="menu-btn" onClick={onMenu} aria-label="Open menu">☰</button>
        <h1>{title}</h1>
      </div>
      <div className="a-right">
        <div className="a-user">
          <span className="avatar">{admin?.name?.charAt(0).toUpperCase()}</span>
          <span className="a-name">{admin?.name}</span>
        </div>
        <button className="btn btn-outline btn-sm" onClick={handleLogout}>Logout</button>
      </div>
    </header>
  );
}
