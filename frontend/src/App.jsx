
import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { SavedJobsProvider } from './context/SavedJobsContext';

import { MainLayout } from './layouts/MainLayout';
import { ProtectedRoute } from './components/ProtectedRoute';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

import { StudentDashboard } from './pages/StudentDashboard';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { ResumeUploadPage } from './pages/ResumeUploadPage';
import { RecommendedJobsPage } from './pages/RecommendedJobsPage';
import { LearningRoadmapPage } from './pages/LearningRoadmapPage';
import { MyApplicationsPage } from './pages/MyApplicationsPage';
import { SavedJobsPage } from './pages/SavedJobsPage';
import { CareerInsightsPage } from './pages/CareerInsightsPage';

import { JobListingPage } from './pages/JobListingPage';
import { JobDetailPage } from './pages/JobDetailPage';

import { RecruiterDashboard } from './pages/RecruiterDashboard';
import { PostJobPage } from './pages/PostJobPage';
import { ManageJobsPage } from './pages/ManageJobsPage';
import { ApplicantsPage } from './pages/ApplicantsPage';
import { RecruiterProfilePage } from './pages/RecruiterProfilePage';
import { RecruiterApplicantsPage } from './pages/RecruiterApplicantsPage';

import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { AdminJobsPage } from './pages/AdminJobsPage';
import { AdminSkillsPage } from './pages/AdminSkillsPage';
import { AdminApplicationsPage } from './pages/AdminApplicationsPage';
import { AdminAuditLogsPage } from './pages/AdminAuditLogsPage';
import { AdminSettingsPage } from './pages/AdminSettingsPage';
import { NotificationsPage } from './pages/NotificationsPage';
import { FeedbackPage } from './pages/FeedbackPage';
import { AdminFeedbackPage } from './pages/AdminFeedbackPage';
import { recruiterService } from './services/recruiter.service';

import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <ToastProvider>
      <ThemeProvider>
        <AuthProvider>
          <BrowserRouter>
            <SavedJobsProvider>
              <Routes>
                <Route path="/" element={<MainLayout />}>
                  {/* Public Routes */}
                  <Route index element={<LandingPage />} />
                  <Route path="login" element={<LoginPage />} />
                  <Route path="register" element={<RegisterPage initialRole="student" />} />
                  <Route path="register/student" element={<RegisterPage initialRole="student" />} />
                  <Route path="register/recruiter" element={<RegisterPage initialRole="recruiter" />} />

                <Route path="jobs" element={<JobListingPage />} />
                <Route path="jobs/:id" element={<JobDetailPage />} />

                {/* Student Routes */}
                <Route
                  path="student/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <StudentDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="student/profile"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <StudentProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="student/resume-upload"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <ResumeUploadPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="student/recommendations"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <RecommendedJobsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="student/roadmap"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <LearningRoadmapPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="student/applications"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <MyApplicationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="student/saved-jobs"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <SavedJobsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="student/career-insights"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <CareerInsightsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="student/notifications"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="student/feedback"
                  element={
                    <ProtectedRoute allowedRoles={['student']}>
                      <FeedbackPage />
                    </ProtectedRoute>
                  }
                />
                {/* Recruiter Routes */}
                <Route
                  path="recruiter/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['recruiter']}>
                      <RecruiterDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="recruiter/post-job"
                  element={
                    <ProtectedRoute allowedRoles={['recruiter']}>
                      <PostJobPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="recruiter/jobs/:id/edit"
                  element={
                    <ProtectedRoute allowedRoles={['recruiter']}>
                      <PostJobPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="recruiter/jobs"
                  element={
                    <ProtectedRoute allowedRoles={['recruiter']}>
                      <ManageJobsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="recruiter/jobs/:id/applicants"
                  element={
                    <ProtectedRoute allowedRoles={['recruiter']}>
                      <ApplicantsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="recruiter/applicants"
                  element={
                    <ProtectedRoute allowedRoles={['recruiter']}>
                      <RecruiterApplicantsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="recruiter/profile"
                  element={
                    <ProtectedRoute allowedRoles={['recruiter']}>
                      <RecruiterProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="recruiter/notifications"
                  element={
                    <ProtectedRoute allowedRoles={['recruiter']}>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="recruiter/feedback"
                  element={
                    <ProtectedRoute allowedRoles={['recruiter']}>
                      <FeedbackPage submitFeedback={recruiterService.submitFeedback} />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Routes */}
                <Route
                  path="admin/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/notifications"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <NotificationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/users"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminUsersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/jobs"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminJobsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/applications"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminApplicationsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/skills"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminSkillsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/feedback"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminFeedbackPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/audit-logs"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminAuditLogsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/settings"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <AdminSettingsPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </SavedJobsProvider>
          </BrowserRouter>
        </AuthProvider>
      </ThemeProvider>
    </ToastProvider>
  );
}
