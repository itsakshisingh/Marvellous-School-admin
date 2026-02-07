import { useState } from 'react';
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
  Sparkles,
  ChevronDown,
  ChevronRight,
  Plus,
  Minus,
  Lock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { hasPermission } from '@/config/permissions';
import './Sidebar.css';

const menuItems = [
  {
    id: 'main',
    icon: LayoutDashboard,
    label: 'Main',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard', permission: 'VIEW_DASHBOARD' },
      { icon: Bell, label: 'Notifications', path: '/admin/notifications', permission: 'MANAGE_NOTIFICATIONS', badge: 3 },
    ],
  },
  {
    id: 'users',
    icon: Users,
    label: 'User Management',
    items: [
      { icon: Users, label: 'Users', path: '/admin/users', permission: 'VIEW_USERS' },
      { icon: UserCheck, label: 'Parents', path: '/admin/parents', permission: 'VIEW_PARENTS' },
      { icon: GraduationCap, label: 'Students', path: '/admin/students', permission: 'VIEW_STUDENTS' },
      { icon: UserCog, label: 'Teachers', path: '/admin/teachers', permission: 'VIEW_USERS' },
      { icon: UserCog, label: 'Managers', path: '/admin/managers', permission: 'VIEW_USERS' },
      { icon: Edit, label: 'Edit Requests', path: '/admin/edit-requests', permission: 'VIEW_EDIT_REQUESTS' },
      { icon: Lock, label: 'Password Reset', path: '/admin/password-reset', permission: 'VIEW_USERS' },
    ],
  },
  {
    id: 'exams',
    icon: BookOpen,
    label: 'Exam Management',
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
      { icon: Activity, label: 'Reattempt Requests', path: '/admin/reattempt-requests', permission: 'VIEW_EXAM_ATTEMPTS' },
      { icon: Key, label: 'Answer Keys', path: '/admin/answer-keys', permission: 'VIEW_ANSWER_KEYS' },
    ],
  },
  {
    id: 'student-features',
    icon: Award,
    label: 'Student Features',
    items: [
      { icon: CreditCard, label: 'Wallet Credit', path: '/admin/wallet-credit', permission: 'CREDIT_WALLET' },
      { icon: Award, label: 'Certificates', path: '/admin/certificates', permission: 'MANAGE_CERTIFICATES' },
      { icon: Package, label: 'Enrollment Plans', path: '/admin/enrollment-plans', permission: 'MANAGE_ENROLLMENT_PLANS', actionButton: '+' },
    ],
  },
  {
    id: 'communication',
    icon: MessageSquare,
    label: 'Communication',
    items: [
      { icon: Mail, label: 'Messages', path: '/admin/messages', permission: 'MANAGE_MESSAGES', badge: 2 },
      { icon: MessageSquare, label: 'Feedback', path: '/admin/feedback', permission: 'MANAGE_FEEDBACK' },
    ],
  },
];

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();
  const [expandedSections, setExpandedSections] = useState(['main']); // Default expand first section
  const [hoveredIcon, setHoveredIcon] = useState(null);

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

  const toggleSection = (sectionId) => {
    setExpandedSections(prev =>
      prev.includes(sectionId)
        ? prev.filter(id => id !== sectionId)
        : [...prev, sectionId]
    );
  };

  const isAnyItemActive = (section) => {
    return section.items.some(item => location.pathname === item.path);
  };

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

      {/* Sidebar - Two Column Layout */}
      <aside className={cn("modern-sidebar", isOpen && "sidebar-open")}>
        {/* Left Icon Column */}
        <div className="icon-sidebar">
          {/* Logo/Brand Icon */}
          <div className="brand-icon">
            <Sparkles className="w-5 h-5" />
          </div>

          {/* Menu Icons */}
          <div className="icon-menu">
            {filteredMenuItems.map((section) => {
              const Icon = section.icon;
              const isExpanded = expandedSections.includes(section.id);
              const isActive = isAnyItemActive(section);

              return (
                <button
                  key={section.id}
                  className={cn(
                    "icon-menu-item",
                    isActive && "active",
                    isExpanded && "expanded"
                  )}
                  onClick={() => toggleSection(section.id)}
                  onMouseEnter={() => setHoveredIcon(section.id)}
                  onMouseLeave={() => setHoveredIcon(null)}
                  title={section.label}
                >
                  <Icon className="w-5 h-5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Menu Panel */}
        <div className="menu-panel">
          {/* Menu Header */}
          <div className="menu-header">
            <Sparkles className="w-5 h-5" />
            <span>Menu</span>
          </div>

          {/* Menu Items */}
          <nav className="menu-nav">
            {filteredMenuItems.map((section) => {
              const isExpanded = expandedSections.includes(section.id);

              return (
                <div key={section.id} className="menu-section">
                  {/* Section Header - Clickable */}
                  <button
                    className={cn(
                      "section-header",
                      isExpanded && "expanded"
                    )}
                    onClick={() => toggleSection(section.id)}
                  >
                    <div className="section-header-content">
                      <section.icon className="w-5 h-5" />
                      <span>{section.label}</span>
                    </div>
                    {section.items.length > 0 && (
                      isExpanded ? (
                        <ChevronDown className="w-4 h-4" />
                      ) : (
                        <ChevronRight className="w-4 h-4" />
                      )
                    )}
                  </button>

                  {/* Section Items - Collapsible */}
                  {isExpanded && (
                    <div className="section-items-container">
                      {section.items.map((item, itemIdx) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;

                        return (
                          <Link
                            key={itemIdx}
                            to={item.path}
                            className={cn("menu-item", isActive && "active")}
                            onClick={() => window.innerWidth < 1024 && onClose()}
                          >
                            <div className="menu-item-content">
                              <Icon className="w-4 h-4" />
                              <span>{item.label}</span>
                            </div>

                            {/* Badge or Action Button */}
                            <div className="menu-item-actions">
                              {item.badge && (
                                <span className="menu-badge">{item.badge}</span>
                              )}
                              {item.actionButton === '+' && (
                                <button className="action-button">
                                  <Plus className="w-3 h-3" />
                                </button>
                              )}
                              {item.actionButton === '-' && (
                                <button className="action-button">
                                  <Minus className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
