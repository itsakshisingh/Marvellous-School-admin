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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import './Sidebar.css';

const menuItems = [
  {
    title: 'main',
    items: [
      { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard' },
      { icon: Bell, label: 'Notifications', path: '/admin/notifications' },
    ],
  },
  {
    title: 'USER MANAGEMENT',
    items: [
      { icon: Users, label: 'Users', path: '/admin/users' },
      { icon: UserCheck, label: 'Parents', path: '/admin/parents' },
      { icon: GraduationCap, label: 'Students', path: '/admin/students' },
      { icon: UserCog, label: 'Student Preferences', path: '/admin/student-preferences' },
      { icon: Edit, label: 'Edit Requests', path: '/admin/edit-requests' },
    ],
  },
  {
    title: 'EXAM MANAGEMENT',
    items: [
      { icon: FolderTree, label: 'Categories', path: '/admin/categories' },
      { icon: Layers, label: 'Sub-Categories', path: '/admin/subcategories' },
      { icon: BookOpen, label: 'Subjects', path: '/admin/subjects' },
      // { icon: UserPlus, label: 'Exam Types', path: '/admin/exam-types' },
      { icon: FileText, label: 'Questions', path: '/admin/questions' },
      // { icon: FileStack, label: 'Question Papers', path: '/admin/question-papers' },
      { icon: ClipboardList, label: 'Exams', path: '/admin/exams' },
      // { icon: Shield, label: 'Exam Rules', path: '/admin/exam-rules' },
      { icon: Layers, label: 'Exam Levels', path: '/admin/exam-levels' },
      { icon: Eye, label: 'Exam Attempts', path: '/admin/exam-attempts' },
      { icon: ShoppingCart, label: 'Exam Purchases', path: '/admin/exam-purchases' },
      // { icon: Activity, label: 'Exam Events', path: '/admin/exam-events' },
      // { icon: CheckSquare, label: 'Results', path: '/admin/results' },
      { icon: Key, label: 'Answer Keys', path: '/admin/answer-keys' },
    ],
  },
  {
    title: 'STUDENT FEATURES',
    items: [
      // { icon: Bookmark, label: 'Bookmarks', path: '/admin/bookmarks' },
      { icon: Trophy, label: 'Rewards', path: '/admin/rewards' },
      { icon: Wallet, label: 'Wallet', path: '/admin/wallet' },
    ],
  },
  // {
  //   title: 'MONITORING',
  //   items: [
  //     { icon: Monitor, label: 'Live Proctor', path: '/admin/proctor' },
  //     { icon: TrendingUp, label: 'Analytics', path: '/admin/analytics' },
  //     { icon: BarChart3, label: 'Reports', path: '/admin/reports' },
  //   ],
  // },
  {
    title: 'COMMUNICATION',
    items: [
      { icon: Mail, label: 'Messages', path: '/admin/messages' },
      { icon: MessageSquare, label: 'Feedback', path: '/admin/feedback' },
    ],
  },
  // {
  //   title: 'SYSTEM',
  //   items: [
  //     { icon: Calculator, label: 'Calculator Settings', path: '/admin/calculator-settings' },
  //     { icon: Settings, label: 'Settings', path: '/admin/settings' },
  //   ],
  // },
];

export default function Sidebar({ isOpen, onClose }) {
  const location = useLocation();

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
          {menuItems.map((section, idx) => (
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
