import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LandingPage from './components/LandingPage';
import Login from './components/Login';
import Register from './components/Register';
import ForgotPassword from './components/ForgotPassword';
import ResetPassword from './components/ResetPassword';
import Dashboard from './components/Dashboard';
import ProjectForm from './components/ProjectForm';
import ProjectDetail from './components/ProjectDetail';
import ScanReport from './components/ScanReport';
import AdminScans from './components/AdminScans';
import AdminAiQuality from './components/AdminAiQuality';
import AdminMlEvaluation from './components/AdminMlEvaluation';
import DefectTracker from './components/DefectTracker';
import TrustAndPrivacy from './components/TrustAndPrivacy';
import IssueExplorerPage from './components/IssueExplorer';
import AnalyticsPage from './components/AnalyticsPage';
import ProtectedRoute from './components/ProtectedRoute';

function Landing() {
  return <LandingPage />;
}

const userOnly = (page) => <ProtectedRoute role={['USER', 'SQA_ENGINEER']}>{page}</ProtectedRoute>;
const anyAuth = (page) => <ProtectedRoute>{page}</ProtectedRoute>;

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/dashboard" element={userOnly(<Dashboard />)} />
      <Route path="/projects/new" element={userOnly(<ProjectForm />)} />
      <Route path="/projects/:id" element={userOnly(<ProjectDetail />)} />
      <Route path="/projects/:id/edit" element={userOnly(<ProjectForm />)} />
      <Route path="/scans/:id" element={anyAuth(<ScanReport />)} />
      <Route path="/analytics" element={userOnly(<AnalyticsPage />)} />
      <Route path="/issues" element={anyAuth(<IssueExplorerPage />)} />
      <Route path="/qa" element={anyAuth(<DefectTracker />)} />
      <Route path="/trust" element={anyAuth(<TrustAndPrivacy />)} />
      <Route
        path="/admin/scans"
        element={
          <ProtectedRoute role="ADMIN">
            <AdminScans />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/analytics"
        element={
          <ProtectedRoute role="ADMIN">
            <AnalyticsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/ml"
        element={
          <ProtectedRoute role="ADMIN">
            <AdminMlEvaluation />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/ai-quality"
        element={
          <ProtectedRoute role="ADMIN">
            <AdminAiQuality />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
