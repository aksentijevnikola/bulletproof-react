import {
  createColumnHelper,
  createSortedRowModel,
  rowSortingFeature,
  sortFn_text,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import type { SampleRecordOutput } from "@/shared/api";
import { ErrorState } from "@/shared/ui/ErrorState";
import { LoadingState } from "@/shared/ui/LoadingState";

import { recordsQueryOptions } from "../api/records-query";

const features = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { text: sortFn_text },
});

const column = createColumnHelper<typeof features, SampleRecordOutput>();
const columns = column.columns([
  column.accessor("title", {
    header: ({ column: titleColumn }) => (
      <button
        className="min-h-6 min-w-6 cursor-pointer underline"
        type="button"
        onClick={() => titleColumn.toggleSorting()}
      >
        Title
      </button>
    ),
    sortFn: "text",
  }),
  column.accessor("summary", { header: "Summary", enableSorting: false }),
  column.accessor("status", { header: "Status", enableSorting: false }),
]);

function RecordTable({ records }: { records: SampleRecordOutput[] }) {
  const table = useTable({ features, columns, data: records, getRowId: (record) => record.id });

  const sorting = table.getColumn("title")?.getIsSorted();

  return (
    <div className="overflow-x-auto rounded-md border">
      <output className="sr-only">
        {sorting && (sorting === "desc" ? "Title sorted descending" : "Title sorted ascending")}
      </output>
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Sample records</caption>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const sort = header.column.getIsSorted();
                const direction =
                  sort === "asc" ? "ascending" : sort === "desc" ? "descending" : undefined;

                return (
                  <th key={header.id} scope="col" aria-sort={direction} className="px-3 py-2">
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </th>
                );
              })}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="border-t">
              <td className="px-3 py-2 align-top">
                <Link
                  className="text-primary inline-block min-h-6 font-medium wrap-anywhere underline"
                  to="/records/$recordId"
                  params={{ recordId: row.original.id }}
                >
                  {row.original.title.trim() ? row.original.title : "Untitled sample record"}
                </Link>
              </td>
              <td className="px-3 py-2 align-top wrap-anywhere">{row.original.summary}</td>
              <td className="px-3 py-2 align-top">{row.original.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function RecordsPage() {
  const query = useQuery(recordsQueryOptions());

  return (
    <div className="space-y-8 py-10 sm:py-14">
      <div>
        <h1 tabIndex={-1} className="text-4xl font-semibold tracking-tight">
          Sample records
        </h1>
      </div>
      <section aria-label="Record list">
        {query.isRefetchError && (
          <ErrorState
            title="Could not refresh sample records"
            onRetry={() => void query.refetch()}
          />
        )}
        {query.isPending ? (
          <LoadingState label="Loading sample records" />
        ) : !query.data ? (
          <ErrorState
            title="Could not load sample records"
            description="The API response failed or was invalid."
            onRetry={() => void query.refetch()}
          />
        ) : query.data.items.length === 0 ? (
          <output className="text-muted-foreground block rounded-md border p-4">
            No sample records
          </output>
        ) : (
          <RecordTable records={query.data.items} />
        )}
      </section>
    </div>
  );
}
