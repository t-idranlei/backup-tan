import React from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";
import MainLayout from "./components/layout/MainLayout";
import Login from "./pages/Login";
import ChangePassword from "./pages/ChangePassword";
import Dashboard from "./pages/Dashboard";
import PrintQueue from "./pages/PrintQueue";
import Archived from "./pages/Archived";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import EmployeeRegistration from "./pages/EmployeeRegistration";
import RegistrationSuccess from "./pages/RegistrationSuccess";

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router basename={import.meta.env.BASE_URL}>
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: "#363636",
              color: "#fff",
              borderRadius: "8px",
            },
          }}
        />
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/employee-registration"
            element={<EmployeeRegistration />}
          />
          <Route
            path="/registration-success"
            element={<RegistrationSuccess />}
          />

          <Route element={<ProtectedRoute />}>
            <Route path="/change-password" element={<ChangePassword />} />

            <Route element={<MainLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/print-queue" element={<PrintQueue />} />
              <Route path="/archived" element={<Archived />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;