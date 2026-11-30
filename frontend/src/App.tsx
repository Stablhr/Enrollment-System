import {useEffect} from 'react';
import {BrowserRouter, Route, Routes} from 'react-router-dom';
import {AppLayout} from './components/AppLayout';
import {ProtectedRoute} from './components/ProtectedRoute';
import {useAuthStore} from './stores/authStore';
import HomePage from './pages/public/HomePage';
import SignInPage from './pages/public/SignInPage';
import SignUpPage from './pages/public/SignUpPage';
import VerifyEmailPage from './pages/public/VerifyEmailPage';
import ForgotPasswordPage from './pages/public/ForgotPasswordPage';
import ResetPasswordPage from './pages/public/ResetPasswordPage';
import NotFoundPage from './pages/public/NotFoundPage';
import StudentHomePage from './pages/student/StudentHomePage';
import ApplyPage from './pages/student/ApplyPage';
import FacultyDashboardPage from './pages/faculty/FacultyDashboardPage';
import ApplicantsPage from './pages/faculty/ApplicantsPage';
import ApplicantDetailPage from './pages/faculty/ApplicantDetailPage';

export default function App() {
  const loadMe = useAuthStore(s => s.loadMe);

  useEffect(() => {
    loadMe();
  }, [loadMe]);

  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />
          <Route path="sign-in" element={<SignInPage />} />
          <Route path="sign-up" element={<SignUpPage />} />
          <Route path="verify-email" element={<VerifyEmailPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
          <Route path="reset-password" element={<ResetPasswordPage />} />

          <Route path="student" element={<ProtectedRoute role="user" />}>
            <Route index element={<StudentHomePage />} />
            <Route path="apply" element={<ApplyPage />} />
          </Route>

          <Route path="faculty" element={<ProtectedRoute role="admin" />}>
            <Route index element={<FacultyDashboardPage />} />
            <Route path="applicants" element={<ApplicantsPage />} />
            <Route path="applicants/:id" element={<ApplicantDetailPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
