import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Search,
  Filter,
  Download,
  AlertCircle,
  Clock,
  BarChart4,
  ServerCrash,
} from "lucide-react";
import { api } from "@/lib/api";

interface ErrorLog {
  id: string;
  timestamp: string;
  level: "error" | "warn" | "info" | "debug";
  message: string;
  stack?: string;
  context?: string;
}

interface ErrorLogsResponse {
  logs: ErrorLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

export function ErrorLogsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [levelFilter, setLevelFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [showDetails, setShowDetails] = useState<string | null>(null);
  const limit = 20;

  // Fetch error logs
  const { data: errorResponse, isLoading } = useQuery<ErrorLogsResponse>({
    queryKey: ["error-logs", searchTerm, levelFilter, currentPage],
    queryFn: async () => {
      const params = new URLSearchParams();
      params.append("page", currentPage.toString());
      params.append("limit", limit.toString());

      if (searchTerm) params.append("search", searchTerm);
      if (levelFilter !== "all") params.append("level", levelFilter);

      const response = await api.get(`/api/error-logs?${params}`);
      if (!response.ok) throw new Error("Failed to fetch error logs");
      return response.json();
    },
  });

  const errorLogs = errorResponse?.logs || [];
  const totalPages = errorResponse?.pagination?.pages || 1;

  const getLevelClass = (level: string) => {
    switch (level) {
      case "error":
        return "bg-red-100 text-red-800";
      case "warn":
        return "bg-yellow-100 text-yellow-800";
      case "info":
        return "bg-blue-100 text-blue-800";
      case "debug":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  const getLevelIcon = (level: string) => {
    switch (level) {
      case "error":
        return <AlertCircle className="h-4 w-4 text-red-600" />;
      case "warn":
        return <AlertCircle className="h-4 w-4 text-yellow-600" />;
      case "info":
        return <BarChart4 className="h-4 w-4 text-blue-600" />;
      case "debug":
        return <BarChart4 className="h-4 w-4 text-gray-600" />;
      default:
        return <BarChart4 className="h-4 w-4 text-gray-600" />;
    }
  };

  const exportLogs = () => {
    if (!errorLogs?.length) return;

    const csvContent = [
      ["Date", "Level", "Message"].join(","),
      ...errorLogs.map((log) =>
        [
          new Date(log.timestamp).toLocaleString(),
          log.level,
          `"${log.message.replace(/"/g, '""')}"`,
        ].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `error-logs-${new Date().toISOString().split("T")[0]}.csv`;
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
          <h1 className="text-2xl font-semibold text-gray-900">Error Logs</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and analyze system error logs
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
            placeholder="Search error messages..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="input pl-10"
          />
        </div>
        <select
          value={levelFilter}
          onChange={(e) => setLevelFilter(e.target.value)}
          className="input"
        >
          <option value="all">All Levels</option>
          <option value="error">Error</option>
          <option value="warn">Warning</option>
          <option value="info">Info</option>
          <option value="debug">Debug</option>
        </select>
        <div className="flex items-center space-x-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <span className="text-sm text-gray-600">
            {errorResponse?.pagination?.total || 0} logs found
          </span>
        </div>
      </div>

      {/* Error Logs */}
      <div className="space-y-4">
        {errorLogs.map((log) => (
          <div key={log.id} className="card p-4 overflow-hidden">
            <div className="flex justify-between">
              <div className="flex items-center space-x-3">
                {getLevelIcon(log.level)}
                <span
                  className={`px-2 py-1 text-xs font-medium rounded-full ${getLevelClass(
                    log.level
                  )}`}
                >
                  {log.level.toUpperCase()}
                </span>
                <span className="text-sm text-gray-500">
                  <Clock className="inline h-4 w-4 mr-1" />
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
              <button
                onClick={() =>
                  setShowDetails(showDetails === log.id ? null : log.id)
                }
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                {showDetails === log.id ? "Hide Details" : "Show Details"}
              </button>
            </div>
            <div className="mt-2">
              <p className="text-sm text-gray-900 font-medium">{log.message}</p>
            </div>
            {showDetails === log.id && log.stack && (
              <div className="mt-4 bg-gray-50 p-4 rounded overflow-auto">
                <pre className="text-xs text-gray-700 whitespace-pre-wrap">
                  {log.stack}
                </pre>
                {log.context && (
                  <div className="mt-2">
                    <h4 className="text-xs font-medium text-gray-700 mb-1">
                      Context:
                    </h4>
                    <pre className="text-xs text-gray-700 whitespace-pre-wrap">
                      {typeof log.context === "string"
                        ? log.context
                        : JSON.stringify(log.context, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {!errorLogs.length && (
          <div className="text-center py-12 card">
            <ServerCrash className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No error logs found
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
