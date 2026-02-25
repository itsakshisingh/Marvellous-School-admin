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
import Settings from './pages/Settings/Settings';
import Parents from './pages/Parents/Parents';
import Students from './pages/Students/Students';
import Managers from './pages/Managers/Managers';
import Notifications from './pages/Notifications/Notifications';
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
          <Route path="subcategories" element={<SubCategories />} />
          <Route path="subjects" element={<Subjects />} />
          <Route path="classes" element={<Classes />} />
          <Route path="batches" element={<Batches />} />
          <Route path="levels" element={<Levels />} />
          <Route path="exam-types" element={<ExamTypes />} />
          <Route path="questions" element={<Questions />} />
          {/* <Route path="question-papers" element={<QuestionPapers />} /> */}
          <Route path="exams" element={<Exams />} />
          <Route path="exams/:examId" element={<ExamDetails />} />
          {/* <Route path="exam-rules" element={<ExamRules />} /> */}
          <Route path="exam-levels" element={<ExamLevels />} />
          <Route path="exam-attempts" element={<ExamAttempts />} />
          <Route path="exam-events" element={<ExamEvents />} />
          <Route path="exam-purchases" element={<ExamPurchases />} />
          <Route path="reattempt-requests" element={<ReattemptRequests />} />
          {/* <Route path="reset-exams" element={<StudentExamReset />} /> */}
          <Route path="enrollment-plans" element={<EnrollmentPlans />} />
          <Route path="results" element={<Results />} />
          <Route path="answer-keys" element={<AnswerKeys />} />
          <Route path="rewards" element={<Rewards />} />
          <Route path="wallet" element={<WalletPage />} />
          <Route path="wallet-credit" element={<WalletCredit />} />
          <Route path="certificates" element={<CertificateGeneration />} />
          <Route path="reports" element={<Reports />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="bookmarks" element={<Bookmarks />} />
          <Route path="proctor" element={<Proctor />} />
          <Route path="live-monitoring" element={<ProctorDashboard />} />
          <Route path="calculator-settings" element={<CalculatorSettings />} />
          <Route path="messages" element={<Messages />} />
          <Route path="feedback" element={<Feedback />} />
          <Route path="password-reset" element={<PasswordReset />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
