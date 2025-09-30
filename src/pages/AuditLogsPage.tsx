import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Filter, Download, Clock, User, Activity } from "lucide-react";
import { api } from "@/lib/api";

interface AuditLog {
  id: string;
  userId: string;
  userEmail: string;
  action: string;
  details: string;
  timestamp: string;
}

interface AuditLogsResponse {
  logs: AuditLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export function AuditLogsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const limit = 20;

  // Fetch audit logs
  const { data: auditResponse, isLoading } = useQuery<AuditLogsResponse>({
    queryKey: ["audit-logs", searchTerm, actionFilter, currentPage],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("page", currentPage.toString());
      params.append("limit", limit.toString());

      if (searchTerm) params.append("search", searchTerm);
      if (actionFilter !== "all") params.append("action", actionFilter);

      const response = await api.get(`/api/audit-logs?${params}`);
      if (!response.ok) throw new Error("Failed to fetch audit logs");
      return response.json();
    },
  });

  const auditLogs = auditResponse?.logs || [];
  const totalPages = auditResponse?.pagination?.pages || 1;

  const exportLogs = () => {
    if (!auditLogs?.length) return;

    const csvContent = [
      ["Date", "User", "Action", "Details"].join(","),
      ...auditLogs.map((log) =>
        [
          new Date(log.timestamp).toLocaleString(),
          log.userEmail,
          log.action,
          `"${log.details || ""}"`,
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Audit Logs</h1>
          <p className="mt-1 text-sm text-gray-500">
            Track user activities and system events
          </p>
        </div>
        <button
          onClick={exportLogs}
          className="btn-secondary inline-flex items-center"
        >
          <Download className="h-4 w-4 mr-2" />
          Export CSV
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search logs..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="input"
        >
          <option value="all">All Actions</option>
          <option value="login">Login</option>
          <option value="signin">Sign In</option>
          <option value="signout">Sign Out</option>
          <option value="create_client">Create Client</option>
          <option value="update_client">Update Client</option>
          <option value="delete_client">Delete Client</option>
          <option value="list_clients">List Clients</option>
          <option value="lock_client">Lock Client</option>
          <option value="unlock_client">Unlock Client</option>
          <option value="create_user">Create User</option>
          <option value="update_user">Update User</option>
          <option value="delete_user">Delete User</option>
          <option value="list_users">List Users</option>
          <option value="credit">Credit Transaction</option>
          <option value="debit">Debit Transaction</option>
        </select>
        <div className="flex items-center space-x-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <span className="text-sm text-gray-600">
            {auditResponse?.pagination?.total || 0} logs found
          </span>
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="card overflow-hidden">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Date & Time
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                User
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Action
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Details
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {auditLogs.map((log) => (
              <tr key={log.id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <Clock className="h-4 w-4 mr-2 text-gray-500" />
                    <span className="text-sm text-gray-900">
                      {new Date(log.timestamp).toLocaleString()}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <User className="h-4 w-4 mr-2 text-blue-500" />
                    <span className="text-sm text-gray-900">
                      {log.userEmail}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center">
                    <Activity className="h-4 w-4 mr-2 text-green-500" />
                    <span className="text-sm font-medium text-gray-900">
                      {log.action}
                    </span>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm text-gray-500">
                    {typeof log.details === "string"
                      ? log.details
                      : JSON.stringify(log.details)}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {!auditLogs.length && (
          <div className="text-center py-12">
            <Activity className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No audit logs found
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Adjust filters to see more results.
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center mt-6">
          <nav className="flex items-center">
            <button
              onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
              disabled={currentPage <= 1}
              className="px-3 py-1 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
            >
              Previous
            </button>
            <div className="mx-4 text-sm text-gray-700">
              Page {currentPage} of {totalPages}
            </div>
            <button
              onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
              disabled={currentPage >= totalPages}
              className="px-3 py-1 rounded-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
            >
              Next
            </button>
          </nav>
        </div>
      )}
    </div>
  );
}
