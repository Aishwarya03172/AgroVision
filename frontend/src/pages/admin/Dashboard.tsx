import { useAuth } from "@/auth/useAuth";

export function AdminDashboard() {
  const { user } = useAuth();

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Platform overview for {user?.email ?? "admin"}.
        </p>
      </div>
      <div className="rounded-xl border border-dashed border-emerald-200 bg-white p-8 text-sm text-slate-500">
        Placeholder for user management, schemes CRUD, and system analytics.
      </div>
    </section>
  );
}
