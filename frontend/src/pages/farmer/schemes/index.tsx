import { useEffect, useState } from "react";
import { ExternalLink, Search } from "lucide-react";
import { ErrorState } from "@/components/ErrorState";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { useSchemes } from "@/features/schemes/hooks";
import { selectClassName } from "@/lib/selectClassName";

export function SchemesPage() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [state, setState] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(t);
  }, [search]);

  const schemesQuery = useSchemes({
    search: debouncedSearch || undefined,
    state: state || undefined,
    category: category || undefined,
    page,
    pageSize: 12,
  });

  const schemes = schemesQuery.data?.schemes ?? [];
  const meta = schemesQuery.data?.meta;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Government Schemes
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Browse support programs and open official apply links.
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-3 p-4 md:grid-cols-3">
          <label className="relative block md:col-span-1">
            <span className="mb-1 block text-xs font-medium text-slate-500">
              Search
            </span>
            <Search className="pointer-events-none absolute bottom-2.5 left-3 h-4 w-4 text-slate-400" />
            <Input
              className="pl-9"
              placeholder="Title, benefits, eligibility…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-500">
              State
            </span>
            <select
              className={selectClassName}
              value={state}
              onChange={(e) => {
                setState(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All states</option>
              {(meta?.states ?? []).map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-500">
              Category
            </span>
            <select
              className={selectClassName}
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All categories</option>
              {(meta?.categories ?? []).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
        </CardContent>
      </Card>

      {schemesQuery.isLoading ? (
        <div className="grid gap-3 md:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-40 rounded-2xl" />
          ))}
        </div>
      ) : schemesQuery.isError ? (
        <ErrorState
          title="Could not load schemes"
          message="Please try again in a moment."
          onRetry={() => void schemesQuery.refetch()}
        />
      ) : schemes.length === 0 ? (
        <EmptyState
          title="No schemes found"
          description="Try clearing filters or using a different search term."
        />
      ) : (
        <>
          <p className="text-xs text-slate-500">
            Showing {schemes.length} of {meta?.total ?? schemes.length} schemes
            {meta ? ` · page ${meta.page} of ${meta.totalPages}` : ""}
          </p>
          <div className="grid gap-3 md:grid-cols-2">
            {schemes.map((scheme) => (
              <Card key={scheme.id}>
                <CardContent className="flex h-full flex-col gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-semibold text-slate-900 dark:text-white">
                        {scheme.title}
                      </h2>
                      <p className="mt-1 line-clamp-3 text-sm text-slate-500">
                        {scheme.description}
                      </p>
                    </div>
                    {scheme.officialUrl ? (
                      <a
                        href={scheme.officialUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        Apply
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    ) : (
                      <Badge tone="neutral">Info only</Badge>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="info">{scheme.category}</Badge>
                    <Badge tone="success">{scheme.state}</Badge>
                  </div>
                  <p className="line-clamp-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Eligibility:
                    </span>{" "}
                    {scheme.eligibility}
                  </p>
                  <p className="line-clamp-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Benefits:
                    </span>{" "}
                    {scheme.benefits}
                  </p>
                </CardContent>
              </Card>
            ))}
          </div>

          {meta && meta.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-xs text-slate-500">
                Page {page} / {meta.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= meta.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
