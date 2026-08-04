import { lazy, Suspense, type ReactNode } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/auth/ProtectedRoute";
import { useAuth } from "@/auth/useAuth";
import { AppShell } from "@/components/AppShell";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Loader } from "@/components/Loader";
import { Skeleton } from "@/components/ui/Skeleton";
import { roleHomePath } from "@/utils";

const LoginPage = lazy(() =>
  import("@/pages/auth/Login").then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import("@/pages/auth/Register").then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import("@/pages/auth/ForgotPassword").then((m) => ({
    default: m.ForgotPasswordPage,
  }))
);
const ResetPasswordPage = lazy(() =>
  import("@/pages/auth/ResetPassword").then((m) => ({
    default: m.ResetPasswordPage,
  }))
);
const FarmerDashboardPage = lazy(() =>
  import("@/pages/farmer/dashboard").then((m) => ({
    default: m.FarmerDashboardPage,
  }))
);
const FarmsPage = lazy(() =>
  import("@/pages/farmer/farms").then((m) => ({ default: m.FarmsPage }))
);
const CropsPage = lazy(() =>
  import("@/pages/farmer/crops").then((m) => ({ default: m.CropsPage }))
);
const WeatherPage = lazy(() =>
  import("@/pages/farmer/weather").then((m) => ({ default: m.WeatherPage }))
);
const MarketPage = lazy(() =>
  import("@/pages/farmer/market").then((m) => ({ default: m.MarketPage }))
);
const SchemesPage = lazy(() =>
  import("@/pages/farmer/schemes").then((m) => ({ default: m.SchemesPage }))
);
const AiPredictionsPage = lazy(() =>
  import("@/pages/farmer/ai").then((m) => ({ default: m.AiPredictionsPage }))
);
const AdminDashboard = lazy(() =>
  import("@/pages/admin/Dashboard").then((m) => ({ default: m.AdminDashboard }))
);
const AgronomistDashboard = lazy(() =>
  import("@/pages/agronomist/Dashboard").then((m) => ({
    default: m.AgronomistDashboard,
  }))
);

function PageFallback() {
  return (
    <div className="space-y-4 p-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-56 rounded-2xl" />
        <Skeleton className="h-56 rounded-2xl" />
      </div>
    </div>
  );
}

function HomeRedirect() {
  const { user, isAuthenticated, isLoading } = useAuth();
  if (isLoading) return <Loader fullPage />;
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;
  return <Navigate to={roleHomePath(user.role)} replace />;
}

function LazyPage({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageFallback />}>{children}</Suspense>
    </ErrorBoundary>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route
        path="/login"
        element={
          <LazyPage>
            <LoginPage />
          </LazyPage>
        }
      />
      <Route
        path="/register"
        element={
          <LazyPage>
            <RegisterPage />
          </LazyPage>
        }
      />
      <Route
        path="/forgot-password"
        element={
          <LazyPage>
            <ForgotPasswordPage />
          </LazyPage>
        }
      />
      <Route
        path="/reset-password"
        element={
          <LazyPage>
            <ResetPasswordPage />
          </LazyPage>
        }
      />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route
            element={<ProtectedRoute allowedRoles={["FARMER", "VIEWER"]} />}
          >
            <Route
              path="/farmer/dashboard"
              element={
                <LazyPage>
                  <FarmerDashboardPage />
                </LazyPage>
              }
            />
            <Route
              path="/farms"
              element={
                <LazyPage>
                  <FarmsPage />
                </LazyPage>
              }
            />
            <Route
              path="/crops"
              element={
                <LazyPage>
                  <CropsPage />
                </LazyPage>
              }
            />
            <Route
              path="/weather"
              element={
                <LazyPage>
                  <WeatherPage />
                </LazyPage>
              }
            />
            <Route
              path="/market"
              element={
                <LazyPage>
                  <MarketPage />
                </LazyPage>
              }
            />
            <Route
              path="/schemes"
              element={
                <LazyPage>
                  <SchemesPage />
                </LazyPage>
              }
            />
            <Route
              path="/ai"
              element={
                <LazyPage>
                  <AiPredictionsPage />
                </LazyPage>
              }
            />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["ADMIN"]} />}>
            <Route
              path="/admin/dashboard"
              element={
                <LazyPage>
                  <AdminDashboard />
                </LazyPage>
              }
            />
          </Route>

          <Route
            element={<ProtectedRoute allowedRoles={["AGRONOMIST", "ADMIN"]} />}
          >
            <Route
              path="/agronomist/dashboard"
              element={
                <LazyPage>
                  <AgronomistDashboard />
                </LazyPage>
              }
            />
          </Route>
        </Route>
      </Route>

      <Route path="/" element={<HomeRedirect />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
