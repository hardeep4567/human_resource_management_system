import { Navigate, Route, Routes } from 'react-router-dom';
import { useSelector } from 'react-redux';
import LoginPage from './pages/LoginPage';
import WorkspaceLayout from './layout/WorkspaceLayout';

export default function App() {
  const user = useSelector((state) => state.auth.user);

  return <Routes>
    <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
    <Route path="*" element={user ? <WorkspaceLayout /> : <Navigate to="/login" replace />} />
  </Routes>;
}
