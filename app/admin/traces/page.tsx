import { listTraces } from '@/lib/db/traces';
import Link from 'next/link';

export default async function TracesPage(
  props: {
    searchParams: Promise<{ search?: string; model?: string; errors?: string; page?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const page = parseInt(searchParams.page || '1', 10);
  const limit = 30;
  const offset = (page - 1) * limit;

  const { traces, total } = await listTraces({
    limit,
    offset,
    search: searchParams.search || undefined,
    model: searchParams.model || undefined,
    hasError: searchParams.errors === 'true' ? true : searchParams.errors === 'false' ? false : undefined,
  });

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold text-foreground">Traces</h1>
      <p className="text-sm text-muted-foreground">{total} total requests</p>

      {/* Filters */}
      <form className="flex flex-wrap gap-2" method="GET">
        <input
          type="text"
          name="search"
          placeholder="Search by request ID..."
          defaultValue={searchParams.search || ''}
          className="px-3 py-1.5 text-sm rounded-md bg-muted border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary w-64"
        />
        <select
          name="errors"
          defaultValue={searchParams.errors || ''}
          className="px-3 py-1.5 text-sm rounded-md bg-muted border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">All</option>
          <option value="true">Errors only</option>
          <option value="false">Success only</option>
        </select>
        <button
          type="submit"
          className="px-4 py-1.5 text-sm rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
        >
          Filter
        </button>
      </form>

      {/* Table */}
      <div className="overflow-x-auto border border-border rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr className="text-left text-muted-foreground">
              <th className="px-3 py-2 font-medium">Request ID</th>
              <th className="px-3 py-2 font-medium">Model</th>
              <th className="px-3 py-2 font-medium">Latency</th>
              <th className="px-3 py-2 font-medium">Steps</th>
              <th className="px-3 py-2 font-medium">Error</th>
              <th className="px-3 py-2 font-medium">Time</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {traces.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-8 text-center text-muted-foreground">
                  No traces found.
                </td>
              </tr>
            ) : (
              traces.map((trace) => (
                <tr key={trace.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-3 py-2">
                    <Link
                      href={`/admin/traces/${trace.id}`}
                      className="text-primary hover:underline font-mono text-xs"
                    >
                      {trace.request_id}
                    </Link>
                  </td>
                  <td className="px-3 py-2 font-mono text-xs text-foreground">
                    {trace.model || '—'}
                  </td>
                  <td className="px-3 py-2 text-foreground">
                    {trace.total_latency_ms ? `${trace.total_latency_ms}ms` : '—'}
                  </td>
                  <td className="px-3 py-2 text-foreground">
                    {trace.steps?.length || 0}
                  </td>
                  <td className="px-3 py-2">
                    {trace.error ? (
                      <span className="text-red-400 text-xs truncate max-w-[200px] block">
                        {trace.error}
                      </span>
                    ) : (
                      <span className="text-green-400 text-xs">OK</span>
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground whitespace-nowrap">
                    {formatTime(trace.created_at)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={buildUrl(searchParams, page - 1)}
                className="px-3 py-1 text-xs rounded bg-muted text-foreground hover:bg-muted/80"
              >
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildUrl(searchParams, page + 1)}
                className="px-3 py-1 text-xs rounded bg-muted text-foreground hover:bg-muted/80"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function buildUrl(params: Record<string, string | undefined>, page: number): string {
  const sp = new URLSearchParams();
  if (params.search) sp.set('search', params.search);
  if (params.model) sp.set('model', params.model);
  if (params.errors) sp.set('errors', params.errors);
  sp.set('page', String(page));
  return `/admin/traces?${sp.toString()}`;
}
