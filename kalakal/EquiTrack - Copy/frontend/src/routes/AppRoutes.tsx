import {
  createBrowserRouter,
  RouterProvider,
  Navigate,
} from "react-router-dom";
import { ProtectedRoute } from "../components/ProtectedRoute";
import { AppShell } from "../components/AppShell";
import { LoginPage } from "../pages/LoginPage";
import { ChangePasswordPage } from "../pages/ChangePasswordPage";
import { MrfPickerPage } from "../pages/MrfPickerPage";
import { KanbanPage } from "../pages/KanbanPage"; // <--- IMPORT THIS
import { ApplicantRecordPage } from "../pages/ApplicationRecordPage";
import { PoolApplicantPage } from "../pages/PoolApplicantPage";
import { ImportPage } from "../pages/ImportPage";

// function RecordStub() {
//   return (
//     <div className="page">
//       <h1>Applicant Record</h1>
//       <p>Record + 201 — coming in 4.7.</p>
//     </div>
//   );
// }

function NotFoundPage() {
  return (
    <div className="page">
      <h1>Page not found</h1>
      <p className="muted">
        That page doesn't exist. <a href="/mrfs">Go to Open MRFs</a>.
      </p>
    </div>
  );
}

const router = createBrowserRouter([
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
      
      // <--- UPDATED THIS ROUTE
      { path: "mrfs/:mrfId/pool", element: <KanbanPage /> }, 
      
      { path: "applications/:applicationId", element: <ApplicantRecordPage /> },

      { path: "pool", element: <PoolApplicantPage /> },
      { path: "import", element: <ImportPage  />},
    ],
  },
  { path: "*", element: <NotFoundPage /> },
]);

export function AppRoutes() {
  return <RouterProvider router={router} />;
}