import { useRef } from "react";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/Table";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

export type DataGridColumn<T> = {
  key: string;
  header: string;
  width?: string;
  cell: (row: T) => React.ReactNode;
};

type DataGridProps<T> = {
  rows: T[];
  columns: Array<DataGridColumn<T>>;
  getRowId: (row: T) => string;
  height?: number;
  rowHeight?: number;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
};

/** Virtualized table for large datasets (farms, crops, alerts, etc.). */
export function DataGrid<T>({
  rows,
  columns,
  getRowId,
  height = 320,
  rowHeight = 52,
  loading,
  emptyTitle = "No rows",
  emptyDescription,
}: DataGridProps<T>) {
  const parentRef = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => rowHeight,
    overscan: 8,
  });

  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div ref={parentRef} className="overflow-auto rounded-xl border border-slate-100 dark:border-slate-800" style={{ height }}>
      <Table>
        <THead>
          <TR>
            {columns.map((col) => (
              <TH key={col.key} className={col.width}>
                {col.header}
              </TH>
            ))}
          </TR>
        </THead>
      </Table>
      <div style={{ height: virtualizer.getTotalSize(), position: "relative" }}>
        {virtualizer.getVirtualItems().map((item) => {
          const row = rows[item.index];
          return (
            <div
              key={getRowId(row)}
              className="absolute left-0 top-0 w-full border-b border-slate-100 dark:border-slate-800"
              style={{
                height: item.size,
                transform: `translateY(${item.start}px)`,
              }}
            >
              <Table>
                <TBody>
                  <TR>
                    {columns.map((col) => (
                      <TD key={col.key} className={col.width}>
                        {col.cell(row)}
                      </TD>
                    ))}
                  </TR>
                </TBody>
              </Table>
            </div>
          );
        })}
      </div>
    </div>
  );
}
