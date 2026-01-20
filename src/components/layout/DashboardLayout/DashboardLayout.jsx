import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from '../Sidebar/Sidebar';
import Header from '../Header/Header';
import './DashboardLayout.css';

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const user = {
    name: 'Tahsan',
    role: 'super_admin',
  };

  return (
    <div className="dashboard-layout">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <div className="dashboard-main">
        <Header onMenuClick={() => setSidebarOpen(true)} user={user} />
        
        <main className="dashboard-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
