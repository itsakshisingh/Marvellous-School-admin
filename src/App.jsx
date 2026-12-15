import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/layout/DashboardLayout/DashboardLayout';
import Login from './pages/Auth/Login';
import Signup from './pages/Auth/Signup';
import Dashboard from './pages/Dashboard/Dashboard';
import Users from './pages/Users/Users';
import Categories from './pages/Categories/Categories';
import SubCategories from './pages/SubCategories/SubCategories';
import Subjects from './pages/Subjects/Subjects';
import ExamTypes from './pages/ExamTypes/ExamTypes';
import Questions from './pages/Questions/Questions';
import Exams from './pages/Exams/Exams';
import ExamDetails from './pages/ExamDetails/ExamDetails';
// import ExamRules from './pages/ExamRules/ExamRules';
import ExamAttempts from './pages/ExamAttempts/ExamAttempts';
import Results from './pages/Results/Results';
import AnswerKeys from './pages/AnswerKeys/AnswerKeys';
import Rewards from './pages/Rewards/Rewards';
import WalletPage from './pages/Wallet/WalletPage';
import Reports from './pages/Reports/Reports';
import Messages from './pages/Messages/Messages';
import Feedback from './pages/Feedback/Feedback';
import StudentQueries from './pages/StudentQueries/StudentQueries';
import Settings from './pages/Settings/Settings';
import Parents from './pages/Parents/Parents';
import Students from './pages/Students/Students';
import Managers from './pages/Managers/Managers';
import Notifications from './pages/Notifications/Notifications';
import Announcements from './pages/Announcements/Announcements';
import EmailPage from './pages/Email/Email';
import SMSPage from './pages/SMS/SMS';
import WhatsAppPage from './pages/WhatsApp/WhatsApp';
// import RolesPermissionsPage from './pages/RolesPermissions/RolesPermissions';
import LearningResources from './pages/LearningResources/LearningResources';
import Bookmarks from './pages/Bookmarks/Bookmarks';
import Proctor from './pages/Proctor/Proctor';
import ProctorDashboard from './pages/Proctor/ProctorDashboard';
import Analytics from './pages/Analytics/Analytics';
import ExamLevels from './pages/ExamLevels/ExamLevels';
// import QuestionPapers from './pages/QuestionPapers/QuestionPapers';
import ExamEvents from './pages/ExamEvents/ExamEvents';
// import StudentPreferences from './pages/StudentPreferences/StudentPreferences';
import ProfileEditRequests from './pages/ProfileEditRequests/ProfileEditRequests';
import CalculatorSettings from './pages/CalculatorSettings/CalculatorSettings';
import ExamPurchases from './pages/ExamPurchases/ExamPurchases';
import EnrollmentPlans from './pages/EnrollmentPlans/EnrollmentPlans';
import WalletCredit from './pages/WalletCredit/WalletCredit';
import CertificateGeneration from './pages/CertificateGeneration/CertificateGeneration';
import Teachers from './pages/Teachers/Teachers';
import PasswordReset from './pages/PasswordReset/PasswordReset';
import ReattemptRequests from './pages/ReattemptRequests/ReattemptRequests';
import Classes from './pages/Classes/Classes';
import Batches from './pages/Batches/Batches';
import Levels from './pages/Levels/Levels';
import Instructions from './pages/Instructions/Instructions';
import UserActivityLogs from './pages/ActivityLogs/UserActivityLogs';
import Institutions from './pages/Institutions/Institutions';
// import StudentExamReset from './pages/StudentExamReset/StudentExamReset';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        {/* Redirect root to dashboard (authentication disabled for now) */}
        <Route path="/" element={<Navigate to="/admin/dashboard" replace />} />

        {/* Protected Admin routes */}
        <Route path="/admin" element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="users" element={<Users />} />
          <Route path="parents" element={<Parents />} />
          <Route path="students" element={<Students />} />
          <Route path="teachers" element={<Teachers />} />
          <Route path="managers" element={<Managers />} />
          {/* <Route path="student-preferences" element={<StudentPreferences />} /> */}
          <Route path="edit-requests" element={<ProfileEditRequests />} />
          <Route path="categories" element={<Categories />} />
          <Route path="subcategories" element={<Navigate to="/admin/categories" replace />} />
          <Route path="subjects" element={<Navigate to="/admin/categories" replace />} />
          <Route path="classes" element={<Classes />} />
          <Route path="batches" element={<Navigate to="/admin/classes" replace />} />
          <Route path="levels" element={<Navigate to="/admin/classes" replace />} />
          <Route path="instructions" element={<Instructions />} />
          <Route path="exam-types" element={<ExamTypes />} />
          <Route path="questions" element={<Questions />} />
          {/* <Route path="question-papers" element={<QuestionPapers />} /> */}
          <Route path="exams" element={<Exams />} />
          <Route path="exams/:examId" element={<ExamDetails />} />
          {/* <Route path="exam-rules" element={<ExamRules />} /> */}
          <Route path="exam-levels" element={<ExamLevels />} />
          <Route path="exam-attempts" element={<ExamAttempts />} />
          <Route path="exam-events" element={<ExamEvents />} />
          <Route path="exam-purchases" element={<ProtectedRoute requiredPermission="VIEW_INVOICES_PURCHASES"><ExamPurchases /></ProtectedRoute>} />
          <Route path="reattempt-requests" element={<ReattemptRequests />} />
          {/* <Route path="reset-exams" element={<StudentExamReset />} /> */}
          <Route path="enrollment-plans" element={<ProtectedRoute requiredPermission="MANAGE_ENROLLMENT_PLANS"><EnrollmentPlans /></ProtectedRoute>} />
          <Route path="results" element={<ProtectedRoute requiredPermission="VIEW_RESULTS"><Results /></ProtectedRoute>} />
          <Route path="answer-keys" element={<ProtectedRoute requiredPermission="VIEW_ANSWER_KEYS"><AnswerKeys /></ProtectedRoute>} />
          <Route path="rewards" element={<Rewards />} />
          <Route path="wallet" element={<ProtectedRoute requiredPermission="VIEW_WALLET"><WalletPage /></ProtectedRoute>} />
          <Route path="wallet-credit" element={<ProtectedRoute requiredPermission="CREDIT_WALLET"><WalletCredit /></ProtectedRoute>} />
          <Route path="certificates" element={<ProtectedRoute requiredPermission="MANAGE_CERTIFICATES"><CertificateGeneration /></ProtectedRoute>} />
          <Route path="reports" element={<ProtectedRoute requiredPermission="VIEW_ANALYTICS"><Reports /></ProtectedRoute>} />
          <Route path="activity-logs" element={<ProtectedRoute requiredPermission="VIEW_ANALYTICS"><UserActivityLogs /></ProtectedRoute>} />
          <Route path="institutions" element={<ProtectedRoute requiredPermission="VIEW_USERS"><Institutions /></ProtectedRoute>} />
          <Route path="analytics" element={<ProtectedRoute requiredPermission="VIEW_ANALYTICS"><Analytics /></ProtectedRoute>} />
          <Route path="announcements" element={<Announcements />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="bookmarks" element={<Bookmarks />} />
          <Route path="proctor" element={<Proctor />} />
          <Route path="live-monitoring" element={<ProctorDashboard />} />
          <Route path="calculator-settings" element={<CalculatorSettings />} />
          <Route path="messages" element={<Messages />} />
          <Route path="email" element={<EmailPage />} />
          <Route path="sms" element={<SMSPage />} />
          <Route path="whatsapp" element={<WhatsAppPage />} />
          <Route path="learning-resources" element={<LearningResources />} />
          <Route path="feedback" element={<Feedback />} />
          <Route path="queries" element={<StudentQueries />} />
          {/* <Route path="roles-permissions" element={<ProtectedRoute requiredPermission="MANAGE_ROLES_PERMISSIONS"><RolesPermissionsPage /></ProtectedRoute>} /> */}
          <Route path="password-reset" element={<PasswordReset />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
