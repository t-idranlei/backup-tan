import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Login } from './pages/Auth/Login';
// import { Dashboard } from './pages/Dashboard';
import { PositionCatalog } from './pages/Positions/PositionCatalog';
import { JdCreate } from './pages/JDs/JdCreate';
import { ChangePassword } from './pages/Auth/ChangePassword';
import { MrfCreate } from './pages/MRFs/MrfCreate';
import { MrfDetail } from './pages/MRFs/MrfDetail';
import { MrfList } from './pages/MRFs/MrfList';

function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<Login />} />

        <Route element={<ProtectedRoute />}>
          <Route path="/dashboard" element={<PositionCatalog />} />
          <Route path="/positions" element={<PositionCatalog />} />

          <Route path="/jds" element={<JdCreate key="new" />} />
          <Route path="/jds/new" element={<JdCreate key="new" />} />
          <Route path="/jds/:id/edit" element={<JdCreate key="edit" />} />

          <Route path="/mrfs" element={<MrfList />} />
          <Route path="/mrfs/new" element={<MrfCreate key="new" />} />
          <Route path="/mrfs/:id/edit" element={<MrfCreate key="edit" />} />
          <Route path="/mrfs/:id" element={<MrfDetail />} />

          <Route path="/change-password" element={<ChangePassword />} />
        </Route>

        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  );
}

export default App;
