import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import {
  Users,
  CreditCard,
  TrendingUp,
  Lock,
  AlertCircle,
  DollarSign,
} from "lucide-react";
import { api } from "@/lib/api";

export function DashboardPage() {
  // Fetch dashboard data from API
  const { data: dashboardData, isLoading: overviewLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const response = await api.get("/api/dashboard");
      if (!response.ok) throw new Error("Failed to fetch dashboard data");
      return response.json();
    },
  });

  // Fetch dashboard overview for detailed stats
  const { data: overview } = useQuery({
    queryKey: ["dashboard-overview"],
    queryFn: async () => {
      const response = await api.get("/api/dashboard/overview");
      if (!response.ok) throw new Error("Failed to fetch dashboard overview");
      return response.json();
    },
    enabled: !!dashboardData, // Only fetch after main dashboard data loads
  });

  // Fetch chart data
  const { data: chartDataResponse } = useQuery({
    queryKey: ["dashboard-charts"],
    queryFn: async () => {
      const response = await api.get("/api/dashboard/charts?days=7");
      if (!response.ok) throw new Error("Failed to fetch chart data");
      return response.json();
    },
    enabled: !!dashboardData, // Only fetch after main dashboard data loads
  });

  // Use real chart data if available, otherwise use mock data
  const chartData = chartDataResponse?.chartData || [
    { date: "2025-08-21", credits: 2200, debits: 1800 },
    { date: "2025-08-22", credits: 2800, debits: 2100 },
    { date: "2025-08-23", credits: 1900, debits: 1600 },
    { date: "2025-08-24", credits: 3200, debits: 2800 },
    { date: "2025-08-25", credits: 2600, debits: 2200 },
    { date: "2025-08-26", credits: 3100, debits: 2500 },
    { date: "2025-08-27", credits: 2900, debits: 2300 },
  ];

  if (overviewLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Overview of your Merchant admin portal
        </p>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Users className="h-8 w-8 text-blue-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  Total Clients
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {overview?.totals.clients}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <DollarSign className="h-8 w-8 text-green-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  Total Balance
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  ${overview?.totals.totalBalance.toLocaleString()}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <TrendingUp className="h-8 w-8 text-yellow-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  Monthly Transactions
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {(overview?.monthly.credits.count || 0) +
                    (overview?.monthly.debits.count || 0)}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <Lock className="h-8 w-8 text-red-600" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  Locked Accounts
                </dt>
                <dd className="text-lg font-medium text-gray-900">
                  {overview?.totals.lockedAccounts}
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Daily Transaction Volume
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="credits"
                stroke="#10B981"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="debits"
                stroke="#EF4444"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Transaction Comparison
          </h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="credits" fill="#10B981" />
              <Bar dataKey="debits" fill="#EF4444" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Recent Activity</h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <CreditCard className="h-5 w-5 text-green-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">
                  Credit to merchant001
                </p>
                <p className="text-sm text-gray-500">$500.00 • 2 hours ago</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">
                  Debit from merchant002
                </p>
                <p className="text-sm text-gray-500">$200.00 • 4 hours ago</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <Users className="h-5 w-5 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900">
                  New client registered
                </p>
                <p className="text-sm text-gray-500">
                  merchant003 • 6 hours ago
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
