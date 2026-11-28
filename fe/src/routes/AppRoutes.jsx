import { Routes, Route } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout.jsx';
import UserLayout from '../layouts/UserLayout.jsx';
import AdminLayout from '../layouts/AdminLayout.jsx';
import ProtectedRoute from './ProtectedRoute.jsx';
import AdminRoute from './AdminRoute.jsx';
import LoginPage from '../pages/auth/LoginPage.jsx';
import RegisterPage from '../pages/auth/RegisterPage.jsx';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage.jsx';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage.jsx';
import HomePage from '../pages/user/HomePage.jsx';
import CourseDetailPage from '../pages/user/CourseDetailPage.jsx';
import CheckoutPage from '../pages/user/CheckoutPage.jsx';
import PaymentResultPage from '../pages/user/PaymentResultPage.jsx';
import AccountHistoryPage from '../pages/user/AccountHistoryPage.jsx';
import MyCoursesPage from '../pages/user/MyCoursesPage.jsx';
import AdminDashboardPage from '../pages/admin/AdminDashboardPage.jsx';
import AdminCoursesPage from '../pages/admin/AdminCoursesPage.jsx';
import AdminUsersPage from '../pages/admin/AdminUsersPage.jsx';
import AdminTransactionsPage from '../pages/admin/AdminTransactionsPage.jsx';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
      </Route>

      <Route element={<UserLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/courses/:slug" element={<CourseDetailPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/checkout/:courseId" element={<CheckoutPage />} />
          <Route path="/payment-result/:orderCode" element={<PaymentResultPage />} />
          <Route path="/my-courses" element={<MyCoursesPage />} />
          <Route path="/account" element={<AccountHistoryPage />} />
          <Route path="/profile" element={<AccountHistoryPage />} />
        </Route>
      </Route>

      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="courses" element={<AdminCoursesPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="transactions" element={<AdminTransactionsPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
