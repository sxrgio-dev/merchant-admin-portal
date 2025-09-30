import React from "react";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { Link } from "react-router-dom";

/** helpers */
function Banner({ kind = "info", children }: { kind?: "info" | "error" | "warn"; children: React.ReactNode }) {
  const color =
    kind === "error"
      ? "bg-red-50 text-red-700 border-red-200"
      : kind === "warn"
      ? "bg-yellow-50 text-yellow-800 border-yellow-200"
      : "bg-blue-50 text-blue-700 border-blue-200";
  return <div className={`border rounded px-3 py-2 text-sm ${color}`}>{children}</div>;
}
function TableSkeleton({ rows = 8, cols = 8 }: { rows?: number; cols?: number }) {
  return (
    <div className="border rounded overflow-hidden">
      <table className="min-w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            {Array.from({ length: cols }).map((_, i) => (
              <th key={i} className="px-3 py-2 text-left">
                &nbsp;
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r} className="border-t">
              {Array.from({ length: cols }).map((_, c) => (
                <td key={c} className="px-3 py-2">
                  <div className="h-3 w-28 bg-gray-200 animate-pulse rounded" />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** types */
type VendingRow = {
  id: number;
  clientMsisdn: string;
  serviceType: "airtime" | "electricity" | "water";
  amount: number;
  meterNumber?: string | null;
  vendorTransactionId: string;
  status: "pending" | "processing" | "completed" | "failed";
  createdAt: string;
};
type HistoryResponse = {
  success: boolean;
  data: VendingRow[];
  pagination: { page: number; limit: number; total: number; pages: number };
};
type ClientsResponse = {
  success: boolean;
  data: string[];
};

/** data */
async function fetchClients() {
  const res = await fetch(`/api/vending/clients`, { credentials: "include" });
  if (!res.ok) throw new Error(await res.text());
  return (await res.json()) as ClientsResponse;
}

async function fetchVending(page: number, limit: number, status?: string, clientMsisdn?: string) {
  const qs = new URLSearchParams();
  qs.set("page", String(page));
  qs.set("limit", String(limit));
  qs.set("serviceTypes", "electricity,water");
  qs.set("sortBy", "createdAt");
  qs.set("sortDir", "desc");
  if (status) qs.set("status", status);
  if (clientMsisdn) qs.set("clientMsisdn", clientMsisdn);

  const res = await fetch(`/api/vending/transactions?` + qs.toString(), { credentials: "include" });
  if (!res.ok) throw new Error(await res.text());
  return (await res.json()) as HistoryResponse;
}

function friendlyError(err: unknown) {
  const msg = String(err ?? "");
  if (msg.toLowerCase().includes("client account not found")) {
    return "No client account for this MSISDN. Create one in Admin → Accounts, or use an existing MSISDN.";
  }
  if (msg.includes("404")) return "Endpoint not found. Confirm backend is running and routes are correct.";
  return msg;
}

/** component */
export default function TokensListPage() {
  const [clientMsisdn, setClientMsisdn] = React.useState<string>("");
  const [status, setStatus] = React.useState<string>("");
  const [page, setPage] = React.useState<number>(1);
  const [limit, setLimit] = React.useState<number>(10);

  const clientsQuery = useQuery({
    queryKey: ["vending-clients"],
    queryFn: () => fetchClients(),
  });
  const clients = clientsQuery.data?.data ?? [];

  const query = useQuery({
    queryKey: ["vending-tokens", clientMsisdn, status, page, limit],
    queryFn: () => fetchVending(page, limit, status, clientMsisdn),
    placeholderData: keepPreviousData, // **FIX**: Correct syntax for TanStack Query v5
    retry: 0,
  });

  const items = query.data?.data ?? [];
  const total = query.data?.pagination?.total ?? 0;
  const pages = Math.max(1, query.data?.pagination?.pages ?? 1);

  React.useEffect(() => {
    if (page > pages) {
      setPage(pages);
    }
  }, [page, pages]);

  return (
    <div className="p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Electricity & Water Tokens</h1>
      </div>

      <div className="grid md:grid-cols-4 gap-3 mb-2">
        <select
          className="border rounded px-3 py-2"
          value={clientMsisdn}
          onChange={(e) => {
            setClientMsisdn(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Clients</option>
          {clients.map((msisdn) => (
            <option key={msisdn} value={msisdn}>
              {msisdn}
            </option>
          ))}
        </select>
        <select
          className="border rounded px-3 py-2"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All status</option>
          <option value="completed">Completed</option>
          <option value="processing">Processing</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
        </select>
        <div className="col-span-2 text-sm text-gray-500 self-center">Filter by client or status.</div>
      </div>

      {query.isError && <Banner kind="error">{friendlyError((query.error as Error)?.message)}</Banner>}
      {query.isLoading && <TableSkeleton rows={8} cols={8} />}
      {!query.isLoading && !query.isError && items.length === 0 && <Banner>No tokens found with the current filters.</Banner>}

      {items.length > 0 && (
        <div className="border rounded overflow-hidden">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left px-3 py-2">Date</th>
                <th className="text-left px-3 py-2">Client MSISDN</th>
                <th className="text-left px-3 py-2">Type</th>
                <th className="text-left px-3 py-2">Meter</th>
                <th className="text-left px-3 py-2">Amount</th>
                <th className="text-left px-3 py-2">Vend Ref</th>
                <th className="text-left px-3 py-2">Status</th>
                <th className="text-left px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((row) => {
                const params = new URLSearchParams({
                  vendorTx: row.vendorTransactionId,
                  msisdn: row.clientMsisdn,
                  meter: row.meterNumber || "",
                });
                const href = `/tokens/reprint?${params.toString()}`;
                return (
                  <tr key={row.id} className="border-t">
                    <td className="px-3 py-2">{new Date(row.createdAt).toLocaleString()}</td>
                    <td className="px-3 py-2 font-mono">{row.clientMsisdn}</td>
                    <td className="px-3 py-2">{row.serviceType.charAt(0).toUpperCase() + row.serviceType.slice(1)}</td>
                    <td className="px-3 py-2">{row.meterNumber ?? "—"}</td>
                    <td className="px-3 py-2">NAD {row.amount}</td>
                    <td className="px-3 py-2 font-mono">{row.vendorTransactionId}</td>
                    <td className="px-3 py-2">{row.status}</td>
                    <td className="px-3 py-2">
                      <Link to={href} className="px-2 py-1 text-xs rounded bg-black text-white hover:opacity-90">
                        Reprint
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {items.length > 0 && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-600">
            Total: {total} • Page {page} / {pages}
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="px-3 py-1 border rounded disabled:opacity-50">
              Prev
            </button>
            <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages} className="px-3 py-1 border rounded disabled:opacity-50">
              Next
            </button>
            <select
              className="border rounded px-2 py-1"
              value={limit}
              onChange={(e) => {
                setLimit(Number(e.target.value));
                setPage(1);
              }}
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n} / page
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}