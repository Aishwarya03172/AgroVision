import { useAuth } from "@/auth/useAuth";

export function AgronomistDashboard() {
  const { user } = useAuth();

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Agronomist Dashboard</h1>
        <p className="mt-1 text-sm text-slate-500">
          Advisory workspace for {user?.firstName ?? "agronomist"}.
        </p>
      </div>
      <div className="rounded-xl border border-dashed border-emerald-200 bg-white p-8 text-sm text-slate-500">
        Placeholder for crop guidance, disease reviews, and farm advisory tools.
      </div>
    </section>
  );
}
