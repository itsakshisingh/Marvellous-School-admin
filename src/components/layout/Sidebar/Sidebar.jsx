import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BookOpen,
  FileText,
  ClipboardList,
  Trophy,
  Wallet,
  BarChart3,
  MessageSquare,
  Settings,
  LogOut,
  FolderTree,
  GraduationCap,
  BookMarked,
  CheckSquare,
  Layers,
  Shield,
  Key,
  Eye,
  Mail,
  Bell,
  Bookmark,
  Monitor,
  TrendingUp,
  UserCheck,
  UserPlus,
  FileStack,
  Activity,
  UserCog,
  Edit,
  Calculator,
  ShoppingCart,
  Package,
  CreditCard,
  Award,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { hasPermission } from '@/config/permissions';
import './Sidebar.css';

const menuItems = [
  {
    title: 'MAIN',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard', permission: 'VIEW_DASHBOARD' },
      { icon: Bell, label: 'Notifications', path: '/admin/notifications', permission: 'MANAGE_NOTIFICATIONS' },
    ],
  },
  {
    title: 'USER MANAGEMENT',
    items: [
      { icon: Users, label: 'Users', path: '/admin/users', permission: 'VIEW_USERS' },
      { icon: UserCheck, label: 'Parents', path: '/admin/parents', permission: 'VIEW_PARENTS' },
      { icon: GraduationCap, label: 'Students', path: '/admin/students', permission: 'VIEW_STUDENTS' },
      { icon: UserCog, label: 'Managers', path: '/admin/managers', permission: 'VIEW_USERS' },
      { icon: Edit, label: 'Edit Requests', path: '/admin/edit-requests', permission: 'VIEW_EDIT_REQUESTS' },
    ],
  },
  {
    title: 'EXAM MANAGEMENT',
    items: [
      { icon: FolderTree, label: 'Categories', path: '/admin/categories', permission: 'MANAGE_CATEGORIES' },
      { icon: Layers, label: 'Sub-Categories', path: '/admin/subcategories', permission: 'MANAGE_SUBCATEGORIES' },
      { icon: BookOpen, label: 'Subjects', path: '/admin/subjects', permission: 'MANAGE_SUBJECTS' },
      { icon: FileText, label: 'Questions', path: '/admin/questions', permission: 'MANAGE_QUESTIONS' },
      { icon: ClipboardList, label: 'Exams', path: '/admin/exams', permission: 'MANAGE_EXAMS' },
      { icon: Layers, label: 'Exam Levels', path: '/admin/exam-levels', permission: 'VIEW_EXAM_LEVELS' },
      { icon: Eye, label: 'Exam Attempts', path: '/admin/exam-attempts', permission: 'VIEW_EXAM_ATTEMPTS' },
      { icon: Trophy, label: 'Results', path: '/admin/results', permission: 'VIEW_EXAM_ATTEMPTS' },
      { icon: ShoppingCart, label: 'Exam Purchases', path: '/admin/exam-purchases', permission: 'VIEW_EXAM_ATTEMPTS' },
      { icon: Key, label: 'Answer Keys', path: '/admin/answer-keys', permission: 'VIEW_ANSWER_KEYS' },
    ],
  },
  {
    title: 'STUDENT FEATURES',
    items: [
      // { icon: Trophy, label: 'Rewards', path: '/admin/rewards', permission: 'CONFIGURE_REWARDS' },
      // { icon: Wallet, label: 'Wallet', path: '/admin/wallet', permission: 'VIEW_WALLET' },
      { icon: CreditCard, label: 'Wallet Credit', path: '/admin/wallet-credit', permission: 'CREDIT_WALLET' },
      { icon: Award, label: 'Certificates', path: '/admin/certificates', permission: 'MANAGE_CERTIFICATES' },
      { icon: Package, label: 'Enrollment Plans', path: '/admin/enrollment-plans', permission: 'MANAGE_ENROLLMENT_PLANS' },
    ],
  },
  {
    title: 'COMMUNICATION',
    items: [
      { icon: Mail, label: 'Messages', path: '/admin/messages', permission: 'MANAGE_MESSAGES' },
      { icon: MessageSquare, label: 'Feedback', path: '/admin/feedback', permission: 'MANAGE_FEEDBACK' },
    ],
  },
];

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();

  // Get user role from localStorage
  const getUserRole = () => {
    try {
      const userStr = localStorage.getItem('user');
      if (userStr) {
        const user = JSON.parse(userStr);
        return user.role;
      }
    } catch (error) {
      console.error('Error parsing user from localStorage:', error);
    }
    return 'admin'; // Default to admin if not found
  };

  const userRole = getUserRole();

  // Filter menu items based on user permissions
  const filteredMenuItems = menuItems.map(section => ({
    ...section,
    items: section.items.filter(item => {
      // If item doesn't have permission requirement, show it
      if (!item.permission) return true;
      // Otherwise check if user has the permission
      return hasPermission(userRole, item.permission);
    })
  })).filter(section => section.items.length > 0); // Remove empty sections

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    window.location.href = '/login';
  };

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="sidebar-overlay lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside className={cn("sidebar", isOpen && "sidebar-open")}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <div className="logo-icon">
              <BookMarked className="w-6 h-6" />
            </div>
            <span className="logo-text">Tabor Study</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          {filteredMenuItems.map((section, idx) => (
            <div key={idx} className="sidebar-section">
              <div className="section-title">{section.title}</div>
              <div className="section-items">
                {section.items.map((item, itemIdx) => {
                  const Icon = item.icon;
                  const isActive = location.pathname === item.path;
                  return (
                    <Link
                      key={itemIdx}
                      to={item.path}
                      className={cn("sidebar-link", isActive && "active")}
                      onClick={() => window.innerWidth < 1024 && onClose()}
                    >
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          {/* Logout button removed - use header logout instead */}
        </div>
      </aside>
    </>
  );
}
