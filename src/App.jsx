import { BrowserRouter as Router, Routes, Route, Navigate, Link } from "react-router-dom";
import { Suspense, useState } from "react";
import { useAuth } from "./context/AuthContext";
import { PanelLockProvider, usePanelLock } from "./context/PanelLockContext";
import Login from "./pages/Login";
import DashboardLayout from "./components/DashboardLayout";
import { Toaster } from "sonner";
import routes from "./route/SidebarRaoute";
import { FaLock, FaUnlock } from "react-icons/fa";

const LoadingSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-gray-50">
    <div className="text-center">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto"></div>
      <p className="mt-4 text-gray-600">Loading Admin Panel...</p>
    </div>
  </div>
);

const LockGuard = ({ path, children }) => {
  const { isPathAllowed, unlockSection } = usePanelLock();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  if (isPathAllowed(path)) {
    return children;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await unlockSection(path, code);
    if (!res.success) {
      setError(res.error);
    } else {
      setError("");
      setCode("");
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-2xl border bg-white dark:bg-gray-900 shadow-lg p-6 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-2xl">
          <FaLock />
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white">
          Section Locked
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Only <strong>Users (Add User)</strong> is open by default. Enter the Admin Unlock Code to unlock <strong>only this section</strong> (other sections will remain locked).
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="password"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setError("");
            }}
            placeholder="Enter Unlock Code"
            className="w-full px-3 py-2.5 rounded-lg border text-sm text-center tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-blue-500"
            autoFocus
          />
          {error && <p className="text-xs text-red-500 font-medium">{error}</p>}
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
          >
            <FaUnlock /> Unlock Panel
          </button>
        </form>
        <div className="pt-2 border-t">
          <Link
            to="/users"
            className="text-xs font-semibold text-blue-600 hover:underline"
          >
            ← Go to Users (Add User)
          </Link>
        </div>
      </div>
    </div>
  );
};

function App() {
  const { isLoggedIn, loading } = useAuth();

  if (loading) return <LoadingSpinner />;

  return (
    <PanelLockProvider>
      <Router>
        <Toaster position="top-right" />
        <Routes>
          {/* Public */}
          <Route path="/login" element={isLoggedIn ? <Navigate to="/users" replace /> : <Login />} />

          {/* Protected */}
          {isLoggedIn ? (
            <Route element={<DashboardLayout />}>
              {routes.map(({ path, component: Component }) => (
                <Route
                  key={path}
                  path={path}
                  element={
                    <LockGuard path={path}>
                      <Suspense fallback={<LoadingSpinner />}>
                        <Component />
                      </Suspense>
                    </LockGuard>
                  }
                />
              ))}
              <Route path="*" element={<Navigate to="/users" replace />} />
            </Route>
          ) : (
            <Route path="*" element={<Navigate to="/login" replace />} />
          )}
        </Routes>
      </Router>
    </PanelLockProvider>
  );
}

export default App;