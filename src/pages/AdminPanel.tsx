import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Search,
  Edit2,
  Building2,
  DollarSign,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownLeft,
  ArrowLeftRight,
  Shield,
  RefreshCw,
  AlertCircle,
  Lock,
  Unlock,
  CreditCard,
  Receipt,
} from "lucide-react";
import { AdminAccount, Transaction } from "../types";
import { api } from "@/lib/api";

export default function AdminPanel() {
  const [searchTerm, setSearchTerm] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedAdminAccount, setSelectedAdminAccount] =
    useState<AdminAccount | null>(null);

  // New state for funding, locking, and closing accounts
  const [isFundModalOpen, setIsFundModalOpen] = useState(false);
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [isCloseModalOpen, setIsCloseModalOpen] = useState(false);
  const [selectedAccountForAction, setSelectedAccountForAction] =
    useState<AdminAccount | null>(null);

  // New state for client transactions
  const [isCreditClientModalOpen, setIsCreditClientModalOpen] = useState(false);
  const [isDebitClientModalOpen, setIsDebitClientModalOpen] = useState(false);
  const [selectedOperationalAccount, setSelectedOperationalAccount] =
    useState<AdminAccount | null>(null);

  // New state for admin account transfers
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [selectedFromAccount, setSelectedFromAccount] =
    useState<AdminAccount | null>(null);

  const queryClient = useQueryClient();

  // Helper functions
  const isAccountLocked = (account: AdminAccount): boolean => {
    return account.description?.startsWith("LOCKED:") || false;
  };

  const isAccountClosed = (account: AdminAccount): boolean => {
    return account.description?.startsWith("CLOSED:") || false;
  };

  const getLockReason = (account: AdminAccount): string | null => {
    if (account.description?.startsWith("LOCKED:")) {
      return account.description.substring(7).trim(); // Remove "LOCKED:" prefix
    }
    return null;
  };

  // Fetch admin accounts
  const {
    data: adminAccountsData,
    isLoading: adminAccountsLoading,
    error: adminAccountsError,
  } = useQuery({
    queryKey: ["admin-accounts"],
    queryFn: async () => {
      const response = await api.get("/api/admin-accounts");
      if (!response.ok) {
        throw new Error("Failed to fetch admin accounts");
      }
      const data = await response.json();
      return data.adminAccounts as AdminAccount[];
    },
  });

  // Fetch users for admin assignment
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const response = await api.get("/api/users");
      if (!response.ok) {
        throw new Error("Failed to fetch users");
      }
      const data = await response.json();
      return data.users || [];
    },
  });

  // Fetch admin transaction stats
  const { data: adminStatsData, isLoading: statsLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const response = await api.get("/api/admin/stats");
      if (!response.ok) {
        throw new Error("Failed to fetch admin stats");
      }
      return response.json();
    },
  });

  // Fetch recent admin transactions
  const { data: recentTransactionsData } = useQuery({
    queryKey: ["admin-transactions"],
    queryFn: async () => {
      const response = await api.get(
        "/api/transactions?accountType=ADMIN&limit=10"
      );
      if (!response.ok) {
        throw new Error("Failed to fetch admin transactions");
      }
      const data = await response.json();
      return data.transactions as Transaction[];
    },
  });

  // Create admin account mutation
  const createAdminAccountMutation = useMutation({
    mutationFn: async (accountData: Partial<AdminAccount>) => {
      const response = await api.post("/api/admin-accounts", accountData);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create admin account");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      setIsCreateModalOpen(false);
    },
  });

  // Update admin account mutation
  const updateAdminAccountMutation = useMutation({
    mutationFn: async ({
      id,
      ...data
    }: Partial<AdminAccount> & { id: number }) => {
      const response = await api.put(`/api/admin-accounts/${id}`, data);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update admin account");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      setIsEditModalOpen(false);
      setSelectedAdminAccount(null);
    },
  });

  // Fund admin account mutation
  const fundAccountMutation = useMutation({
    mutationFn: async ({
      id,
      amount,
      description,
    }: {
      id: number;
      amount: number;
      description?: string;
    }) => {
      const response = await api.post(`/api/admin-accounts/${id}/fund`, {
        amount,
        description,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to fund account");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      setIsFundModalOpen(false);
      setSelectedAccountForAction(null);
    },
  });

  // Lock/unlock admin account mutation
  const lockAccountMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: number; reason?: string }) => {
      const response = await api.put(`/api/admin-accounts/${id}/lock`, {
        reason,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update lock status");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
      setIsLockModalOpen(false);
      setSelectedAccountForAction(null);
    },
  });

  // Close admin account mutation
  const closeAccountMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: number; reason?: string }) => {
      const response = await api.put(`/api/admin-accounts/${id}/close`, {
        reason,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to close account");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      setIsCloseModalOpen(false);
      setSelectedAccountForAction(null);
    },
  });

  // Credit client mutation
  const creditClientMutation = useMutation({
    mutationFn: async ({
      adminAccountId,
      clientMsisdn,
      amount,
      description,
      reference,
      otpCode,
    }: {
      adminAccountId: number;
      clientMsisdn: string;
      amount: number;
      description?: string;
      reference?: string;
      otpCode: string;
    }) => {
      const response = await api.post(
        `/api/admin-accounts/${adminAccountId}/credit-client`,
        {
          clientMsisdn,
          amount,
          description,
          reference,
          otpCode,
        }
      );
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to credit client");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      setIsCreditClientModalOpen(false);
      setSelectedOperationalAccount(null);
    },
  });

  // Debit client mutation
  const debitClientMutation = useMutation({
    mutationFn: async ({
      adminAccountId,
      clientMsisdn,
      amount,
      description,
      reference,
      otpCode,
    }: {
      adminAccountId: number;
      clientMsisdn: string;
      amount: number;
      description?: string;
      reference?: string;
      otpCode: string;
    }) => {
      const response = await api.post(
        `/api/admin-accounts/${adminAccountId}/debit-client`,
        {
          clientMsisdn,
          amount,
          description,
          reference,
          otpCode,
        }
      );
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to debit client");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      setIsDebitClientModalOpen(false);
      setSelectedOperationalAccount(null);
    },
  });

  // Transfer between admin accounts mutation
  const transferAccountMutation = useMutation({
    mutationFn: async ({
      fromAccountId,
      toAccountId,
      amount,
      description,
      reference,
      otpCode,
    }: {
      fromAccountId: number;
      toAccountId: number;
      amount: number;
      description?: string;
      reference?: string;
      otpCode: string;
    }) => {
      const response = await api.post("/api/admin-accounts/transfer", {
        fromAccountId,
        toAccountId,
        amount,
        description,
        reference,
        otpCode,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to transfer funds");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-accounts"] });
      queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
      setIsTransferModalOpen(false);
      setSelectedFromAccount(null);
    },
  });

  const filteredAdminAccounts =
    adminAccountsData?.filter(
      (account) =>
        account.accountName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        account.description?.toLowerCase().includes(searchTerm.toLowerCase())
    ) || [];

  const handleEditAdminAccount = (account: AdminAccount) => {
    setSelectedAdminAccount(account);
    setIsEditModalOpen(true);
  };

  // Handlers for new account actions
  const handleFundAccount = (account: AdminAccount) => {
    setSelectedAccountForAction(account);
    setIsFundModalOpen(true);
  };

  const handleLockAccount = (account: AdminAccount) => {
    setSelectedAccountForAction(account);
    setIsLockModalOpen(true);
  };

  const handleCloseAccount = (account: AdminAccount) => {
    setSelectedAccountForAction(account);
    setIsCloseModalOpen(true);
  };

  // Handlers for client transactions
  const handleCreditClient = (account: AdminAccount) => {
    setSelectedOperationalAccount(account);
    setIsCreditClientModalOpen(true);
  };

  const handleDebitClient = (account: AdminAccount) => {
    setSelectedOperationalAccount(account);
    setIsDebitClientModalOpen(true);
  };

  // Handler for admin account transfers
  const handleTransferFunds = (account: AdminAccount) => {
    setSelectedFromAccount(account);
    setIsTransferModalOpen(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "NAD",
    }).format(amount); // Amount is already in dollars, no need to divide by 100
  };

  const getAccountTypeColor = (type: string) => {
    switch (type) {
      case "SYSTEM":
        return "bg-blue-100 text-blue-800";
      case "RESERVE":
        return "bg-green-100 text-green-800";
      case "OPERATIONAL":
        return "bg-yellow-100 text-yellow-800";
      case "SETTLEMENT":
        return "bg-purple-100 text-purple-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (adminAccountsLoading || statsLoading || usersLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (adminAccountsError) {
    return (
      <div className="text-center text-red-600 p-4">
        Error loading admin panel: {(adminAccountsError as Error).message}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Admin Panel</h1>
          <p className="text-gray-600">
            Manage system funds and admin accounts
          </p>
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => queryClient.invalidateQueries()}
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>Add Admin Account</span>
          </button>
        </div>
      </div>

      {/* System Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <Building2 className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Admin Accounts
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {adminAccountsData?.length || 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Admin Balance
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(
                  adminAccountsData?.reduce(
                    (sum, account) => sum + account.balance,
                    0
                  ) || 0
                )}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <TrendingUp className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Today's Credits
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {adminStatsData?.todayCredits?.count || 0}
              </p>
              <p className="text-sm text-gray-500">
                {formatCurrency(adminStatsData?.todayCredits?.amount || 0)}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <TrendingDown className="h-8 w-8 text-red-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Today's Debits
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {adminStatsData?.todayDebits?.count || 0}
              </p>
              <p className="text-sm text-gray-500">
                {formatCurrency(adminStatsData?.todayDebits?.amount || 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Admin Accounts Management */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-medium text-gray-900">
              Admin Accounts
            </h3>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search admin accounts..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Account
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Admin User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Balance
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAdminAccounts.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-4 text-center text-gray-500"
                    >
                      No admin accounts found.
                    </td>
                  </tr>
                ) : (
                  filteredAdminAccounts.map((account) => (
                    <tr key={account.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Shield className="h-5 w-5 text-blue-600 mr-3" />
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {account.accountName}
                            </div>
                            <div className="text-sm text-gray-500">
                              ID: {account.id}
                            </div>
                            {account.description && (
                              <div className="text-xs text-gray-400 mt-1">
                                {account.description}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getAccountTypeColor(
                            account.accountType
                          )}`}
                        >
                          {account.accountType}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">
                          {account.adminUser ? (
                            <span>
                              {account.adminUser.fullName ||
                                account.adminUser.email}
                              <div className="text-xs text-gray-500">
                                {account.adminUser.email}
                              </div>
                            </span>
                          ) : (
                            <span className="text-gray-400 italic">
                              No admin assigned
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(account.balance)}
                        </div>
                        {account.balance < 100000 && ( // Less than $1,000
                          <div className="flex items-center text-xs text-orange-600">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Low balance
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="space-y-1">
                          {isAccountClosed(account) ? (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-gray-100 text-gray-800">
                              Closed
                            </span>
                          ) : isAccountLocked(account) ? (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-red-100 text-red-800">
                              Locked
                            </span>
                          ) : (
                            <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-100 text-green-800">
                              Active
                            </span>
                          )}
                          {getLockReason(account) && (
                            <div className="text-xs text-gray-500">
                              {getLockReason(account)}
                            </div>
                          )}
                          {account.closeReason && (
                            <div className="text-xs text-gray-500">
                              {account.closeReason}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => handleEditAdminAccount(account)}
                            className="text-blue-600 hover:text-blue-800"
                            title="Edit account"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleFundAccount(account)}
                            className="text-green-600 hover:text-green-800"
                            title="Fund account"
                            disabled={
                              isAccountLocked(account) ||
                              isAccountClosed(account)
                            }
                          >
                            <DollarSign className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleLockAccount(account)}
                            className={`${
                              isAccountLocked(account)
                                ? "text-orange-600 hover:text-orange-800"
                                : "text-red-600 hover:text-red-800"
                            }`}
                            title={
                              isAccountLocked(account)
                                ? "Unlock account"
                                : "Lock account"
                            }
                            disabled={isAccountClosed(account)}
                          >
                            {isAccountLocked(account) ? (
                              <Unlock className="h-4 w-4" />
                            ) : (
                              <Lock className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            onClick={() => handleCloseAccount(account)}
                            className="text-gray-600 hover:text-gray-800"
                            title="Close account"
                            disabled={isAccountClosed(account)}
                          >
                            <AlertCircle className="h-4 w-4" />
                          </button>
                          {/* Transfer button for any non-closed account */}
                          {!isAccountClosed(account) && (
                            <button
                              onClick={() => handleTransferFunds(account)}
                              className="text-purple-600 hover:text-purple-800"
                              title="Transfer funds"
                            >
                              <ArrowLeftRight className="h-4 w-4" />
                            </button>
                          )}
                          {/* Transaction buttons for operational accounts */}
                          {account.accountType === "OPERATIONAL" &&
                            !isAccountLocked(account) &&
                            !isAccountClosed(account) && (
                              <>
                                <button
                                  onClick={() => handleCreditClient(account)}
                                  className="text-blue-600 hover:text-blue-800"
                                  title="Credit client"
                                >
                                  <CreditCard className="h-4 w-4" />
                                </button>
                                <button
                                  onClick={() => handleDebitClient(account)}
                                  className="text-orange-600 hover:text-orange-800"
                                  title="Debit client"
                                >
                                  <Receipt className="h-4 w-4" />
                                </button>
                              </>
                            )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Recent Admin Transactions */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Recent Admin Transactions
          </h3>
          <div className="space-y-3">
            {recentTransactionsData && recentTransactionsData.length > 0 ? (
              recentTransactionsData.map((transaction) => {
                return (
                  <div
                    key={transaction.id}
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-3">
                      {transaction.type === "CREDIT" ? (
                        <ArrowUpRight className="h-5 w-5 text-red-600" />
                      ) : (
                        <ArrowDownLeft className="h-5 w-5 text-green-600" />
                      )}
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {transaction.reference}
                        </div>
                        <div className="text-sm text-gray-500">
                          {transaction.fromAccountType} →{" "}
                          {transaction.toAccountType}
                        </div>
                        {transaction.description && (
                          <div className="text-xs text-gray-400">
                            {transaction.description}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div
                        className={`text-sm font-medium ${
                          transaction.type === "CREDIT"
                            ? "text-red-800"
                            : "text-green-800"
                        }`}
                      >
                        {transaction.type === "CREDIT" ? "-" : "+"}
                        {formatCurrency(transaction.amount)}
                      </div>
                      <div className="text-xs text-gray-500">
                        {transaction.createdAt
                          ? new Date(transaction.createdAt).toLocaleString()
                          : "N/A"}
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center text-gray-500 py-4">
                No recent admin transactions found.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Create Admin Account Modal */}
      {isCreateModalOpen && (
        <CreateAdminAccountModal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={(data) => createAdminAccountMutation.mutate(data)}
          isLoading={createAdminAccountMutation.isPending}
          users={usersData || []}
        />
      )}

      {/* Edit Admin Account Modal */}
      {isEditModalOpen && selectedAdminAccount && (
        <EditAdminAccountModal
          isOpen={isEditModalOpen}
          account={selectedAdminAccount}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedAdminAccount(null);
          }}
          onSubmit={(data) =>
            updateAdminAccountMutation.mutate({
              id: selectedAdminAccount.id,
              ...data,
            })
          }
          isLoading={updateAdminAccountMutation.isPending}
          users={usersData || []}
        />
      )}

      {/* Fund Account Modal */}
      <FundAccountModal
        isOpen={isFundModalOpen}
        account={selectedAccountForAction}
        onClose={() => {
          setIsFundModalOpen(false);
          setSelectedAccountForAction(null);
        }}
        onSubmit={(data) => {
          if (selectedAccountForAction) {
            fundAccountMutation.mutate({
              id: selectedAccountForAction.id,
              ...data,
            });
          }
        }}
        isLoading={fundAccountMutation.isPending}
      />

      {/* Lock Account Modal */}
      <LockAccountModal
        isOpen={isLockModalOpen}
        account={selectedAccountForAction}
        onClose={() => {
          setIsLockModalOpen(false);
          setSelectedAccountForAction(null);
        }}
        onSubmit={(data) => {
          if (selectedAccountForAction) {
            lockAccountMutation.mutate({
              id: selectedAccountForAction.id,
              ...data,
            });
          }
        }}
        isLoading={lockAccountMutation.isPending}
      />

      {/* Close Account Modal */}
      <CloseAccountModal
        isOpen={isCloseModalOpen}
        account={selectedAccountForAction}
        onClose={() => {
          setIsCloseModalOpen(false);
          setSelectedAccountForAction(null);
        }}
        onSubmit={(data) => {
          if (selectedAccountForAction) {
            closeAccountMutation.mutate({
              id: selectedAccountForAction.id,
              ...data,
            });
          }
        }}
        isLoading={closeAccountMutation.isPending}
      />

      {/* Credit Client Modal */}
      <CreditClientModal
        isOpen={isCreditClientModalOpen}
        account={selectedOperationalAccount}
        onClose={() => {
          setIsCreditClientModalOpen(false);
          setSelectedOperationalAccount(null);
        }}
        onSubmit={(data) => {
          if (selectedOperationalAccount) {
            creditClientMutation.mutate({
              adminAccountId: selectedOperationalAccount.id,
              ...data,
            });
          }
        }}
        isLoading={creditClientMutation.isPending}
      />

      {/* Debit Client Modal */}
      <DebitClientModal
        isOpen={isDebitClientModalOpen}
        account={selectedOperationalAccount}
        onClose={() => {
          setIsDebitClientModalOpen(false);
          setSelectedOperationalAccount(null);
        }}
        onSubmit={(data) => {
          if (selectedOperationalAccount) {
            debitClientMutation.mutate({
              adminAccountId: selectedOperationalAccount.id,
              ...data,
            });
          }
        }}
        isLoading={debitClientMutation.isPending}
      />

      {/* Transfer Modal */}
      <TransferModal
        isOpen={isTransferModalOpen}
        fromAccount={selectedFromAccount}
        adminAccounts={adminAccountsData || []}
        onClose={() => {
          setIsTransferModalOpen(false);
          setSelectedFromAccount(null);
        }}
        onSubmit={(data) => {
          if (selectedFromAccount) {
            transferAccountMutation.mutate({
              fromAccountId: selectedFromAccount.id,
              ...data,
            });
          }
        }}
        isLoading={transferAccountMutation.isPending}
      />
    </div>
  );
}

// Create Admin Account Modal Component
interface CreateAdminAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: Partial<AdminAccount>) => void;
  isLoading: boolean;
  users: any[];
}

function CreateAdminAccountModal({
  isOpen,
  onClose,
  onSubmit,
  isLoading,
  users,
}: CreateAdminAccountModalProps) {
  const [formData, setFormData] = useState<Partial<AdminAccount>>({
    accountName: "",
    accountType: "OPERATIONAL",
    balance: 0,
    description: "",
    adminUserId: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("=== CREATE FORM SUBMISSION ===");
    console.log(
      "Form data being submitted:",
      JSON.stringify(formData, null, 2)
    );
    onSubmit(formData);
    // Reset form
    setFormData({
      accountName: "",
      accountType: "OPERATIONAL",
      balance: 0,
      description: "",
      adminUserId: "",
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Create Admin Account
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Account Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.accountName}
                  onChange={(e) =>
                    setFormData({ ...formData, accountName: e.target.value })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Account Type *
                </label>
                <select
                  required
                  value={formData.accountType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      accountType: e.target
                        .value as AdminAccount["accountType"],
                    })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="SYSTEM">System</option>
                  <option value="RESERVE">Reserve</option>
                  <option value="OPERATIONAL">Operational</option>
                  <option value="SETTLEMENT">Settlement</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Initial Balance ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.balance || 0}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      balance: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Assigned Admin User (Optional)
                </label>
                <select
                  value={formData.adminUserId || ""}
                  onChange={(e) => {
                    console.log("Admin user selected:", e.target.value);
                    setFormData({
                      ...formData,
                      adminUserId: e.target.value || undefined,
                    });
                  }}
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">No assigned user</option>
                  {users.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName} ({user.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>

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

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? "Creating..." : "Create Account"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Edit Admin Account Modal Component
interface EditAdminAccountModalProps {
  isOpen: boolean;
  account: AdminAccount;
  onClose: () => void;
  onSubmit: (data: Partial<AdminAccount>) => void;
  isLoading: boolean;
  users: any[];
}

function EditAdminAccountModal({
  isOpen,
  account,
  onClose,
  onSubmit,
  isLoading,
  users,
}: EditAdminAccountModalProps) {
  const [formData, setFormData] = useState<Partial<AdminAccount>>({
    ...account,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Edit Admin Account
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Account Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.accountName}
                  onChange={(e) =>
                    setFormData({ ...formData, accountName: e.target.value })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Account Type *
                </label>
                <select
                  required
                  value={formData.accountType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      accountType: e.target
                        .value as AdminAccount["accountType"],
                    })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="SYSTEM">System</option>
                  <option value="RESERVE">Reserve</option>
                  <option value="OPERATIONAL">Operational</option>
                  <option value="SETTLEMENT">Settlement</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Current Balance
                </label>
                <input
                  type="text"
                  readOnly
                  value={new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "NAD",
                  }).format(account.balance || 0)}
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 bg-gray-100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Admin User
                </label>
                <select
                  value={formData.adminUserId || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      adminUserId: e.target.value || undefined,
                    })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">No admin user assigned</option>
                  {users?.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.fullName || user.email} ({user.role})
                    </option>
                  ))}
                </select>
              </div>
            </div>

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

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? "Updating..." : "Update Account"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Fund Account Modal Component
function FundAccountModal({
  isOpen,
  onClose,
  account,
  onSubmit,
  isLoading,
}: {
  isOpen: boolean;
  onClose: () => void;
  account: AdminAccount | null;
  onSubmit: (data: { amount: number; description?: string }) => void;
  isLoading: boolean;
}) {
  const [formData, setFormData] = useState({
    amount: "",
    description: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(formData.amount);
    if (amount > 0) {
      onSubmit({
        amount: amount, // Direct dollar amount
        description: formData.description || undefined,
      });
      setFormData({ amount: "", description: "" });
    }
  };

  if (!isOpen || !account) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Fund Account: {account.accountName}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Amount (NAD) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={formData.amount}
                onChange={(e) =>
                  setFormData({ ...formData, amount: e.target.value })
                }
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="0.00"
              />
            </div>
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
                placeholder="Optional funding description..."
              />
            </div>
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:opacity-50"
              >
                {isLoading ? "Funding..." : "Fund Account"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Lock Account Modal Component
function LockAccountModal({
  isOpen,
  onClose,
  account,
  onSubmit,
  isLoading,
}: {
  isOpen: boolean;
  onClose: () => void;
  account: AdminAccount | null;
  onSubmit: (data: { reason?: string }) => void;
  isLoading: boolean;
}) {
  const [reason, setReason] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (account) {
      const isCurrentlyLocked =
        account.description?.startsWith("LOCKED:") || false;
      onSubmit({
        reason: isCurrentlyLocked
          ? undefined
          : reason || "Account locked via admin panel",
      });
      setReason("");
    }
  };

  if (!isOpen || !account) return null;

  const isCurrentlyLocked = account.description?.startsWith("LOCKED:") || false;
  const isLocking = !isCurrentlyLocked;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            {isLocking ? "Lock" : "Unlock"} Account: {account.accountName}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <p className="text-sm text-gray-600 mb-4">
                {isLocking
                  ? "Are you sure you want to lock this account? This will prevent any transactions."
                  : "Are you sure you want to unlock this account?"}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Reason {isLocking && "*"}
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required={isLocking}
                rows={3}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder={`Reason for ${
                  isLocking ? "locking" : "unlocking"
                } the account...`}
              />
            </div>
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className={`px-4 py-2 text-white rounded-md disabled:opacity-50 ${
                  isLocking
                    ? "bg-red-600 hover:bg-red-700"
                    : "bg-orange-600 hover:bg-orange-700"
                }`}
              >
                {isLoading
                  ? `${isLocking ? "Locking" : "Unlocking"}...`
                  : `${isLocking ? "Lock" : "Unlock"} Account`}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Close Account Modal Component
function CloseAccountModal({
  isOpen,
  onClose,
  account,
  onSubmit,
  isLoading,
}: {
  isOpen: boolean;
  onClose: () => void;
  account: AdminAccount | null;
  onSubmit: (data: { reason?: string }) => void;
  isLoading: boolean;
}) {
  const [reason, setReason] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      reason: reason || undefined,
    });
    setReason("");
  };

  if (!isOpen || !account) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Close Account: {account.accountName}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <p className="text-sm text-gray-600 mb-4">
                <strong>Warning:</strong> This action will permanently close the
                account. The account will be marked as closed and cannot be
                reactivated. Current balance:{" "}
                {new Intl.NumberFormat("en-US", {
                  style: "currency",
                  currency: "NAD",
                }).format(account.balance || 0)}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Reason for closing
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Optional reason for closing the account..."
              />
            </div>
            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 disabled:opacity-50"
              >
                {isLoading ? "Closing..." : "Close Account"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Credit Client Modal Component
interface CreditClientModalProps {
  isOpen: boolean;
  account: AdminAccount | null;
  onClose: () => void;
  onSubmit: (data: {
    clientMsisdn: string;
    amount: number;
    description?: string;
    reference?: string;
    otpCode: string;
  }) => void;
  isLoading: boolean;
}

function CreditClientModal({
  isOpen,
  account,
  onClose,
  onSubmit,
  isLoading,
}: CreditClientModalProps) {
  const [clientMsisdn, setClientMsisdn] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [isOtpGenerated, setIsOtpGenerated] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState<string | null>(null);
  const [generatingOtp, setGeneratingOtp] = useState(false);

  const generateOTP = async () => {
    try {
      setGeneratingOtp(true);
      const response = await api.post(
        "/api/admin-accounts/generate-transaction-otp",
        {
          action: "credit_client",
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to generate OTP");
      }

      const data = await response.json();
      setIsOtpGenerated(true);
      setOtpExpiresAt(data.expiresAt);
      alert(
        "OTP has been generated and logged to console. Check the backend console for the OTP code."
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountValue = parseFloat(amount);
    if (amountValue <= 0) {
      alert("Amount must be greater than 0");
      return;
    }
    if (!isOtpGenerated || !otpCode) {
      alert("Please generate and enter the OTP code");
      return;
    }
    onSubmit({
      clientMsisdn,
      amount: amountValue,
      description: description || undefined,
      reference: reference || undefined,
      otpCode,
    });
    // Reset form
    setClientMsisdn("");
    setAmount("");
    setDescription("");
    setReference("");
    setOtpCode("");
    setIsOtpGenerated(false);
    setOtpExpiresAt(null);
  };

  if (!isOpen || !account) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Credit Client from: {account.accountName}
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Available Balance:{" "}
            {new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "NAD",
            }).format(account.balance || 0)}
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Client MSISDN *
              </label>
              <input
                type="text"
                value={clientMsisdn}
                onChange={(e) => setClientMsisdn(e.target.value)}
                required
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g. +1234567890"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Amount (NAD) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Reference
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                maxLength={100}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Optional reference"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                maxLength={200}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Optional description"
              />
            </div>

            {/* OTP Section */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Security Verification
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
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                required
                disabled={!isOtpGenerated}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? "Processing..." : "Credit Client"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Debit Client Modal Component
interface DebitClientModalProps {
  isOpen: boolean;
  account: AdminAccount | null;
  onClose: () => void;
  onSubmit: (data: {
    clientMsisdn: string;
    amount: number;
    description?: string;
    reference?: string;
    otpCode: string;
  }) => void;
  isLoading: boolean;
}

function DebitClientModal({
  isOpen,
  account,
  onClose,
  onSubmit,
  isLoading,
}: DebitClientModalProps) {
  const [clientMsisdn, setClientMsisdn] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [isOtpGenerated, setIsOtpGenerated] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState<string | null>(null);
  const [generatingOtp, setGeneratingOtp] = useState(false);

  const generateOTP = async () => {
    try {
      setGeneratingOtp(true);
      const response = await api.post(
        "/api/admin-accounts/generate-transaction-otp",
        {
          action: "debit_client",
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to generate OTP");
      }

      const data = await response.json();
      setIsOtpGenerated(true);
      setOtpExpiresAt(data.expiresAt);
      alert(
        "OTP has been generated and logged to console. Check the backend console for the OTP code."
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountValue = parseFloat(amount);
    if (amountValue <= 0) {
      alert("Amount must be greater than 0");
      return;
    }
    if (!isOtpGenerated || !otpCode) {
      alert("Please generate and enter the OTP code");
      return;
    }
    onSubmit({
      clientMsisdn,
      amount: amountValue,
      description: description || undefined,
      reference: reference || undefined,
      otpCode,
    });
    // Reset form
    setClientMsisdn("");
    setAmount("");
    setDescription("");
    setReference("");
    setOtpCode("");
    setIsOtpGenerated(false);
    setOtpExpiresAt(null);
  };

  if (!isOpen || !account) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Debit Client to: {account.accountName}
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Account Balance:{" "}
            {new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "NAD",
            }).format(account.balance || 0)}
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Client MSISDN *
              </label>
              <input
                type="text"
                value={clientMsisdn}
                onChange={(e) => setClientMsisdn(e.target.value)}
                required
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g. +1234567890"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Amount (NAD) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Reference
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                maxLength={100}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Optional reference"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                maxLength={200}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Optional description"
              />
            </div>

            {/* OTP Section */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Security Verification
                </label>
                <button
                  type="button"
                  onClick={generateOTP}
                  disabled={generatingOtp || isOtpGenerated}
                  className="px-3 py-1 text-xs bg-orange-600 text-white rounded hover:bg-orange-700 disabled:opacity-50"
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
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                required
                disabled={!isOtpGenerated}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-100"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 bg-orange-600 text-white rounded-md hover:bg-orange-700 disabled:opacity-50"
              >
                {isLoading ? "Processing..." : "Debit Client"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

// Transfer Modal Component
interface TransferModalProps {
  isOpen: boolean;
  fromAccount: AdminAccount | null;
  adminAccounts: AdminAccount[];
  onClose: () => void;
  onSubmit: (data: {
    toAccountId: number;
    amount: number;
    description?: string;
    reference?: string;
    otpCode: string;
  }) => void;
  isLoading: boolean;
}

function TransferModal({
  isOpen,
  fromAccount,
  adminAccounts,
  onClose,
  onSubmit,
  isLoading,
}: TransferModalProps) {
  const [toAccountId, setToAccountId] = useState("");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [reference, setReference] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [isOtpGenerated, setIsOtpGenerated] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState<string | null>(null);
  const [generatingOtp, setGeneratingOtp] = useState(false);

  const generateOTP = async () => {
    try {
      setGeneratingOtp(true);
      const response = await api.post(
        "/api/admin-accounts/generate-transaction-otp",
        {
          action: "transfer",
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to generate OTP");
      }

      const data = await response.json();
      setIsOtpGenerated(true);
      setOtpExpiresAt(data.expiresAt);
      alert(
        "OTP has been generated and logged to console. Check the backend console for the OTP code."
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountValue = parseFloat(amount);
    if (amountValue <= 0) {
      alert("Amount must be greater than 0");
      return;
    }
    if (!toAccountId) {
      alert("Please select a destination account");
      return;
    }
    if (!isOtpGenerated || !otpCode) {
      alert("Please generate and enter the OTP code");
      return;
    }
    onSubmit({
      toAccountId: parseInt(toAccountId),
      amount: amountValue,
      description: description || undefined,
      reference: reference || undefined,
      otpCode,
    });
    // Reset form
    setToAccountId("");
    setAmount("");
    setDescription("");
    setReference("");
    setOtpCode("");
    setIsOtpGenerated(false);
    setOtpExpiresAt(null);
  };

  // Filter available accounts (exclude source account and closed accounts)
  const availableAccounts = adminAccounts.filter(
    (account) =>
      account.id !== fromAccount?.id &&
      !account.description?.startsWith("CLOSED:")
  );

  if (!isOpen || !fromAccount) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-md shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Transfer Funds from: {fromAccount.accountName}
          </h3>
          <p className="text-sm text-gray-600 mb-4">
            Available Balance:{" "}
            {new Intl.NumberFormat("en-US", {
              style: "currency",
              currency: "NAD",
            }).format(fromAccount.balance || 0)}
          </p>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Transfer To *
              </label>
              <select
                value={toAccountId}
                onChange={(e) => setToAccountId(e.target.value)}
                required
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-purple-500 focus:border-purple-500"
              >
                <option value="">Select destination account</option>
                {availableAccounts.map((account) => (
                  <option key={account.id} value={account.id}>
                    {account.accountName} ({account.accountType}) -{" "}
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "NAD",
                    }).format(account.balance || 0)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Amount (NAD) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Reference
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                maxLength={100}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                placeholder="Optional reference"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                maxLength={200}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-purple-500 focus:border-purple-500"
                placeholder="Optional description"
              />
            </div>

            {/* OTP Section */}
            <div className="border-t pt-4">
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700">
                  Security Verification
                </label>
                <button
                  type="button"
                  onClick={generateOTP}
                  disabled={generatingOtp || isOtpGenerated}
                  className="px-3 py-1 text-xs bg-purple-600 text-white rounded hover:bg-purple-700 disabled:opacity-50"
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
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                required
                disabled={!isOtpGenerated}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-purple-500 focus:border-purple-500 disabled:bg-gray-100"
              />
            </div>

            <div className="flex justify-end space-x-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading}
                className="px-4 py-2 bg-purple-600 text-white rounded-md hover:bg-purple-700 disabled:opacity-50"
              >
                {isLoading ? "Processing..." : "Transfer Funds"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
