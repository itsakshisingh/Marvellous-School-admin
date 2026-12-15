import { Menu, Bell, Search, User, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import GoogleTranslate from '@/components/GoogleTranslate';
import './Header.css';

export default function Header({ onMenuClick, user }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <header className="dashboard-header">
      <div className="header-left">
        <Button
          variant="ghost"
          size="icon"
          className="menu-btn lg:hidden"
          onClick={onMenuClick}
        >
          <Menu className="w-5 h-5" />
        </Button>

        <div className="header-greeting">
          <h1 className="greeting-text"> {user?.name || 'Admin'}</h1>
          <p className="greeting-date">
            Exam Date: {new Date().toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}
          </p>
        </div>
      </div>

      <div className="header-right">
        <div className="header-search-box">
          <Search className="header-search-icon" />
          <Input
            type="search"
            placeholder="Search..."
            className="header-search-input"
          />
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="icon-btn"
          onClick={() => navigate('/admin/notifications')}
          title="Notifications"
        >
          <Bell className="w-5 h-5 text-gray-600 hover:text-purple-600" />
        </Button>

        <div className="user-profile">
          <div className="user-avatars">
            <div className="avatar">
              <User className="w-4 h-4" />
            </div>
            <div className="avatar">
              <User className="w-4 h-4" />
            </div>
            <div className="avatar">
              <User className="w-4 h-4" />
            </div>
            <div className="avatar-more">5+</div>
          </div>
          {/* <button
            className="invite-btn"
            onClick={() => window.open('https://www.vbspu.ac.in/en', '_blank')}
          >
            <User className="w-4 h-4" />
            <span>Invite Students</span>
          </button> */}
        </div>

        <GoogleTranslate />

        <Button
          variant="ghost"
          size="icon"
          className="icon-btn logout-btn"
          onClick={handleLogout}
          title="Logout"
        >
          <LogOut className="w-5 h-5" />
        </Button>
      </div>
    </header>
  );
}
