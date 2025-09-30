import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Search,
  Download,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowRightLeft,
  DollarSign,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Building2,
  Phone,
  Globe,
} from "lucide-react";
import { Account } from "../types";
import { api } from "@/lib/api";

export default function TransactionsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [accountTypeFilter, setAccountTypeFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState({ start: "", end: "" });
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(20);

  const queryClient = useQueryClient();

  // Fetch transactions with pagination and filters
  const {
    data: transactionsData,
    isLoading,
    error,
  } = useQuery({
    queryKey: [
      "transactions",
      currentPage,
      pageSize,
      searchTerm,
      typeFilter,
      statusFilter,
      accountTypeFilter,
      dateRange,
    ],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: pageSize.toString(),
      });

      if (searchTerm) params.append("search", searchTerm);
      if (typeFilter !== "all") params.append("type", typeFilter);
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (accountTypeFilter !== "all")
        params.append("accountType", accountTypeFilter);
      if (dateRange.start) params.append("startDate", dateRange.start);
      if (dateRange.end) params.append("endDate", dateRange.end);

      const response = await api.get(`/api/transactions?${params}`);
      if (!response.ok) {
        throw new Error("Failed to fetch transactions");
      }
      return response.json();
    },
  });

  // Fetch accounts for transaction creation
  const { data: accountsData } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => {
      const response = await api.get("/api/accounts");
      if (!response.ok) {
        throw new Error("Failed to fetch accounts");
      }
      const data = await response.json();
      return data.accounts as Account[];
    },
  });

  // Create transaction mutation
  const createTransactionMutation = useMutation({
    mutationFn: async (transactionData: any) => {
      console.log(
        "Creating transaction with SOAP integration:",
        transactionData
      );

      let response: Response;

      // Route to SOAP-integrated endpoints
      switch (transactionData.type) {
        case "CREDIT":
          console.log("Processing SOAP credit transaction...");
          response = await api.creditAccount(
            transactionData.clientMsisdn,
            transactionData.amount,
            transactionData.reference,
            transactionData.description,
            transactionData.otpCode
          );
          break;

        case "DEBIT":
          console.log("Processing SOAP debit transaction...");
          response = await api.debitAccount(
            transactionData.clientMsisdn,
            transactionData.amount,
            transactionData.reference,
            transactionData.description,
            transactionData.otpCode
          );
          break;

        default:
          throw new Error("Invalid transaction type");
      }

      console.log("Transaction response status:", response.status);

      if (!response.ok) {
        const error = await response.json();
        console.error("Transaction error:", error);
        throw new Error(
          error.error || error.message || "Failed to create transaction"
        );
      }

      const result = await response.json();
      console.log("Transaction success result:", result);
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["transactions"] });
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setIsCreateModalOpen(false);
    },
  });

  const transactions = transactionsData?.transactions || [];
  const pagination = transactionsData?.pagination || {};

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "NAD",
    }).format(amount); // Amount is already in dollars from backend
  };

  const getTransactionIcon = (type: string) => {
    if (type === "CREDIT") {
      return <ArrowDownLeft className="h-5 w-5 text-green-600" />;
    } else if (type === "DEBIT") {
      return <ArrowUpRight className="h-5 w-5 text-red-600" />;
    } else {
      return <ArrowRightLeft className="h-5 w-5 text-blue-600" />;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "COMPLETED":
        return <CheckCircle className="h-4 w-4 text-green-600" />;
      case "PENDING":
        return <Clock className="h-4 w-4 text-yellow-600" />;
      case "FAILED":
        return <XCircle className="h-4 w-4 text-red-600" />;
      case "CANCELLED":
        return <AlertCircle className="h-4 w-4 text-gray-600" />;
      default:
        return <Clock className="h-4 w-4 text-gray-600" />;
    }
  };

  const getAccountTypeIcon = (accountType: string) => {
    switch (accountType) {
      case "CLIENT":
        return <Phone className="h-4 w-4 text-blue-600" />;
      case "ADMIN":
        return <Building2 className="h-4 w-4 text-purple-600" />;
      case "EXTERNAL":
        return <Globe className="h-4 w-4 text-orange-600" />;
      default:
        return <DollarSign className="h-4 w-4 text-gray-600" />;
    }
  };

  const parseMetadata = (metadata: string | undefined) => {
    if (!metadata) return {};
    try {
      return JSON.parse(metadata);
    } catch {
      return {};
    }
  };

  const exportTransactions = async () => {
    const params = new URLSearchParams();
    if (searchTerm) params.append("search", searchTerm);
    if (typeFilter !== "all") params.append("type", typeFilter);
    if (statusFilter !== "all") params.append("status", statusFilter);
    if (dateRange.start) params.append("startDate", dateRange.start);
    if (dateRange.end) params.append("endDate", dateRange.end);
    params.append("export", "true");

    window.open(`/api/transactions/export?${params}`, "_blank");
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-red-600 p-4">
        Error loading transactions: {(error as Error).message}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Transaction Management
          </h1>
          <p className="text-gray-600">
            Unified transaction system for all account types
          </p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={exportTransactions}
            className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
          >
            <Download className="h-4 w-4" />
            <span>Export</span>
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>New Transaction</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <input
              type="text"
              placeholder="Search by reference, description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Types</option>
            <option value="CREDIT">Credit</option>
            <option value="DEBIT">Debit</option>
            <option value="TRANSFER">Transfer</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Status</option>
            <option value="COMPLETED">Completed</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select
            value={accountTypeFilter}
            onChange={(e) => setAccountTypeFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">All Account Types</option>
            <option value="CLIENT">Client</option>
            <option value="ADMIN">Admin</option>
            <option value="EXTERNAL">External</option>
          </select>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) =>
                setDateRange({ ...dateRange, start: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) =>
                setDateRange({ ...dateRange, end: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <ArrowDownLeft className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Credits</p>
              <p className="text-2xl font-bold text-gray-900">
                {transactions.filter((t: any) => t.type === "CREDIT").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <ArrowUpRight className="h-8 w-8 text-red-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Debits</p>
              <p className="text-2xl font-bold text-gray-900">
                {transactions.filter((t: any) => t.type === "DEBIT").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <ArrowRightLeft className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Vending</p>
              <p className="text-2xl font-bold text-gray-900">
                {transactions.filter((t: any) => t.type === "VENDING").length}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-purple-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Volume</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(
                  transactions.reduce(
                    (sum: number, t: any) => sum + t.amount,
                    0
                  )
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Transaction
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type & Flow
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  From
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  To
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Amount
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {transactions.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-4 text-center text-gray-500"
                  >
                    No transactions found.
                  </td>
                </tr>
              ) : (
                transactions.map((transaction: any) => {
                  const metadata = parseMetadata(transaction.metadata);
                  return (
                    <tr key={transaction.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {transaction.reference}
                          </div>
                          <div className="text-sm text-gray-500">
                            ID: {transaction.id}
                          </div>
                          {transaction.description && (
                            <div className="text-xs text-gray-400 mt-1">
                              {transaction.description}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          {getTransactionIcon(transaction.type)}
                          <div>
                            <div
                              className={`text-sm font-medium ${
                                transaction.type === "CREDIT"
                                  ? "text-green-800"
                                  : transaction.type === "DEBIT"
                                  ? "text-red-800"
                                  : "text-blue-800"
                              }`}
                            >
                              {transaction.type}
                            </div>
                            <div className="text-xs text-gray-500">
                              {transaction.fromAccountType} →{" "}
                              {transaction.toAccountType}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          {getAccountTypeIcon(transaction.fromAccountType)}
                          <div>
                            <div className="text-sm text-gray-900">
                              {transaction.fromAccountId || (
                                <span className="text-gray-400">
                                  {metadata.adminAccountName ||
                                    metadata.externalProvider ||
                                    "NULL"}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-500">
                              {transaction.fromAccountType}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          {getAccountTypeIcon(transaction.toAccountType)}
                          <div>
                            <div className="text-sm text-gray-900">
                              {transaction.toAccountId || (
                                <span className="text-gray-400">
                                  {metadata.adminAccountName ||
                                    metadata.externalProvider ||
                                    "NULL"}
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-gray-500">
                              {transaction.toAccountType}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(transaction.amount)}
                        </div>
                        <div className="text-xs text-gray-500">
                          Interface: {transaction.interface}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center space-x-2">
                          {getStatusIcon(transaction.status)}
                          <span
                            className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                              transaction.status === "COMPLETED"
                                ? "bg-green-100 text-green-800"
                                : transaction.status === "PENDING"
                                ? "bg-yellow-100 text-yellow-800"
                                : transaction.status === "FAILED"
                                ? "bg-red-100 text-red-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {transaction.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        <div>
                          {transaction.createdAt
                            ? new Date(
                                transaction.createdAt
                              ).toLocaleDateString()
                            : "N/A"}
                        </div>
                        <div className="text-xs">
                          {transaction.createdAt
                            ? new Date(
                                transaction.createdAt
                              ).toLocaleTimeString()
                            : ""}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.total > pageSize && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Previous
              </button>
              <button
                onClick={() =>
                  setCurrentPage(Math.min(pagination.pages, currentPage + 1))
                }
                disabled={currentPage === pagination.pages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing{" "}
                  <span className="font-medium">
                    {(currentPage - 1) * pageSize + 1}
                  </span>{" "}
                  to{" "}
                  <span className="font-medium">
                    {Math.min(currentPage * pageSize, pagination.total)}
                  </span>{" "}
                  of <span className="font-medium">{pagination.total}</span>{" "}
                  results
                </p>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() =>
                      setCurrentPage(
                        Math.min(pagination.pages, currentPage + 1)
                      )
                    }
                    disabled={currentPage === pagination.pages}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50"
                  >
                    Next
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create Transaction Modal */}
      {isCreateModalOpen && accountsData && (
        <CreateTransactionModal
          isOpen={isCreateModalOpen}
          accounts={accountsData}
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={(data) => createTransactionMutation.mutate(data)}
          isLoading={createTransactionMutation.isPending}
        />
      )}
    </div>
  );
}

// Create Transaction Modal Component
interface CreateTransactionModalProps {
  isOpen: boolean;
  accounts: Account[];
  onClose: () => void;
  onSubmit: (data: any) => void;
  isLoading: boolean;
}

function CreateTransactionModal({
  isOpen,
  accounts,
  onClose,
  onSubmit,
  isLoading,
}: CreateTransactionModalProps) {
  const [transactionType, setTransactionType] = useState<"CREDIT" | "DEBIT">(
    "CREDIT"
  );
  const [formData, setFormData] = useState({
    amount: 0,
    reference: "",
    description: "",
    toAccountId: "",
    fromAccountId: "",
    otpCode: "",
  });
  const [isOtpGenerated, setIsOtpGenerated] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState<string | null>(null);
  const [generatingOtp, setGeneratingOtp] = useState(false);

  const generateOTP = async () => {
    try {
      setGeneratingOtp(true);

      // Map transaction types to backend expected actions
      let action: string;
      switch (transactionType) {
        case "CREDIT":
          action = "credit";
          break;
        case "DEBIT":
          action = "debit";
          break;
        default:
          throw new Error("Invalid transaction type");
      }

      const response = await api.requestOTP(action);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(
          error.error || error.message || "Failed to generate OTP"
        );
      }

      const data = await response.json();
      setIsOtpGenerated(true);
      setOtpExpiresAt(new Date(Date.now() + 5 * 60 * 1000).toISOString()); // 5 minutes from now

      // Show success message with email information
      alert(
        `✅ OTP Generated Successfully!\n\n` +
          `📧 An OTP has been sent to your registered email address.\n` +
          `🕒 The code will expire in 5 minutes.\n\n` +
          `For testing: ${data.code}\n` +
          `(In production, only the email will contain the code)`
      );
    } catch (error) {
      alert(
        `Failed to generate OTP: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      );
    } finally {
      setGeneratingOtp(false);
    }
  };

  const resetForm = () => {
    setFormData({
      amount: 0,
      reference: "",
      description: "",
      toAccountId: "",
      fromAccountId: "",
      otpCode: "",
    });
    setIsOtpGenerated(false);
    setOtpExpiresAt(null);
    setGeneratingOtp(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const transactionData = {
      type: transactionType,
      amount: formData.amount, // Send amount in dollars, let backend handle cents conversion
      reference: formData.reference,
      description: formData.description,
      otpCode: formData.otpCode,
    };

    if (transactionType === "CREDIT") {
      onSubmit({
        ...transactionData,
        clientMsisdn: formData.toAccountId, // Backend expects clientMsisdn for admin-accounts endpoint
      });
    } else if (transactionType === "DEBIT") {
      onSubmit({
        ...transactionData,
        clientMsisdn: formData.fromAccountId, // Backend expects clientMsisdn for admin-accounts endpoint
      });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Create New Transaction
          </h3>

          {/* Transaction Type Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Transaction Type
            </label>
            <div className="flex space-x-4">
              {(["CREDIT", "DEBIT"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setTransactionType(type)}
                  className={`px-4 py-2 rounded-md text-sm font-medium ${
                    transactionType === type
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Amount ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={formData.amount || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      amount:
                        e.target.value === ""
                          ? 0
                          : parseFloat(e.target.value) || 0,
                    })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Reference *
                </label>
                <input
                  type="text"
                  required
                  value={formData.reference}
                  onChange={(e) =>
                    setFormData({ ...formData, reference: e.target.value })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            {/* Account Selection based on transaction type */}
            {transactionType === "CREDIT" && (
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  To Account *
                </label>
                <select
                  required
                  value={formData.toAccountId}
                  onChange={(e) =>
                    setFormData({ ...formData, toAccountId: e.target.value })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select account</option>
                  {accounts.map((account) => (
                    <option key={account.msisdn} value={account.msisdn}>
                      {account.msisdn} - {account.client?.companyName} ($
                      {(account.balance || 0).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {transactionType === "DEBIT" && (
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  From Account *
                </label>
                <select
                  required
                  value={formData.fromAccountId}
                  onChange={(e) =>
                    setFormData({ ...formData, fromAccountId: e.target.value })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select account</option>
                  {accounts.map((account) => (
                    <option key={account.msisdn} value={account.msisdn}>
                      {account.msisdn} - {account.client?.companyName} ($
                      {(account.balance || 0).toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                rows={3}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Security Verification *
                </label>
                <button
                  type="button"
                  onClick={generateOTP}
                  disabled={generatingOtp || isOtpGenerated}
                  className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
                >
                  {generatingOtp
                    ? "Generating..."
                    : isOtpGenerated
                    ? "OTP Generated"
                    : "Generate OTP"}
                </button>
              </div>
              {isOtpGenerated && (
                <div className="mb-2">
                  <p className="text-xs text-green-600">
                    ✓ OTP generated and sent to console. Check backend logs for
                    the 6-digit code.
                  </p>
                  {otpExpiresAt && (
                    <p className="text-xs text-gray-500">
                      Expires at: {new Date(otpExpiresAt).toLocaleTimeString()}
                    </p>
                  )}
                </div>
              )}
              <input
                type="text"
                required
                maxLength={6}
                value={formData.otpCode}
                onChange={(e) =>
                  setFormData({ ...formData, otpCode: e.target.value })
                }
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter 6-digit OTP"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? "Processing..." : "Create Transaction"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
