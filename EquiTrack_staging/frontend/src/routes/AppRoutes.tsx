import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
  Link,
} from "react-router-dom";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { AppShell } from "../components/AppShell";
import { LoginPage } from "../pages/LoginPage";
import { ChangePasswordPage } from "../pages/ChangePasswordPage";
import { MrfPickerPage } from "../pages/MrfPickerPage";
import { KanbanPage } from "../pages/KanbanPage";
import { ApplicantRecordPage } from "../pages/ApplicationRecordPage";
import { PoolApplicantPage } from "../pages/PoolApplicantPage";
import { ImportPage } from "../pages/ImportPage";
import { EndorsedDashboardPage } from "../pages/EndorsedDashboardPage";

function NotFoundPage() {
  return (
    <div className="page">
      <h1>Page not found</h1>
      <p className="muted">
        That page doesn't exist. <Link to="/mrfs">Go to Open MRFs</Link>.
      </p>
    </div>
  );
}

const router = createBrowserRouter(
  [
    { path: "/login", element: <LoginPage /> },
    {
      path: "/change-password",
      element: (
        <ProtectedRoute>
          <ChangePasswordPage />
        </ProtectedRoute>
      ),
    },
    {
      path: "/",
      element: (
        <ProtectedRoute>
          <AppShell />
        </ProtectedRoute>
      ),
      children: [
        { index: true, element: <Navigate to="/mrfs" replace /> },
        { path: "mrfs", element: <MrfPickerPage /> },
        { path: "mrfs/:mrfId/pool", element: <KanbanPage /> },
        {
          path: "applications/:applicationId",
          element: <ApplicantRecordPage />,
        },
        { path: "pool", element: <PoolApplicantPage /> },
        { path: "import", element: <ImportPage /> },
        { path: "dashboard", element: <EndorsedDashboardPage /> },
      ],
    },
    { path: "*", element: <NotFoundPage /> },
  ],
  { basename: import.meta.env.BASE_URL },
);

export function AppRoutes() {
  return <RouterProvider router={router} />;
}
