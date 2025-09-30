import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Search,
  Edit2,
  Phone,
  Building2,
  Lock,
  Unlock,
  DollarSign,
  //AlertCircle,
  XCircle,
} from "lucide-react";
import { Account, Client } from "../types";
import { api } from "@/lib/api";
import AccountLockModal from "../components/AccountLockModal";

export default function AccountsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isLockModalOpen, setIsLockModalOpen] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<Account | null>(null);

  const queryClient = useQueryClient();

  // Fetch accounts with client information
  const {
    data: accountsData,
    isLoading,
    error,
  } = useQuery({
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

  // Fetch clients for account creation
  const { data: clientsData } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => {
      const response = await api.get("/api/clients");
      if (!response.ok) {
        throw new Error("Failed to fetch clients");
      }
      const data = await response.json();
      return data.clients as Client[];
    },
  });

  // Create account mutation
  const createAccountMutation = useMutation({
    mutationFn: async (accountData: Partial<Account>) => {
      const response = await api.post("/api/accounts", accountData);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create account");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setIsCreateModalOpen(false);
    },
  });

  // Update account mutation
  const updateAccountMutation = useMutation({
    mutationFn: async ({
      msisdn,
      ...data
    }: Partial<Account> & { msisdn: string }) => {
      const response = await api.put(`/api/accounts/${msisdn}`, data);
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to update account");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setIsEditModalOpen(false);
      setSelectedAccount(null);
    },
  });

  // 🔒 SOAP-Integrated Lock/Unlock Account Mutation
  const toggleLockMutation = useMutation({
    mutationFn: async ({
      msisdn,
      reason,
      otpCode,
      isLocking,
    }: {
      msisdn: string;
      reason?: string;
      otpCode: string;
      isLocking: boolean;
    }) => {
      if (isLocking) {
        // Lock account using SOAP integration
        const response = await api.lockAccount(msisdn, reason!, otpCode);
        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || "Failed to lock account");
        }
        return response.json();
      } else {
        // Unlock account using SOAP integration
        const response = await api.unlockAccount(msisdn, otpCode);
        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.message || "Failed to unlock account");
        }
        return response.json();
      }
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setIsLockModalOpen(false);
      setSelectedAccount(null);

      // Show success message with SOAP details
      const action = data.data?.locked ? "locked" : "unlocked";
      alert(
        `✅ Account ${action} successfully!\n🌐 SOAP Status: ${
          data.data?.soapStatus || "SUCCESS"
        }`
      );
    },
    onError: (error: Error) => {
      alert(`❌ Operation failed: ${error.message}`);
    },
  });

  // Close account mutation
  const closeAccountMutation = useMutation({
    mutationFn: async ({
      msisdn,
      reason,
    }: {
      msisdn: string;
      reason?: string;
    }) => {
      const response = await api.put(`/api/accounts/${msisdn}/close`, {
        reason,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to close account");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
    },
  });

  const filteredAccounts =
    accountsData?.filter((account) => {
      const matchesSearch =
        account.msisdn.toLowerCase().includes(searchTerm.toLowerCase()) ||
        account.client?.companyName
          ?.toLowerCase()
          .includes(searchTerm.toLowerCase());

      const matchesStatus =
        statusFilter === "all" || account.status === statusFilter;

      return matchesSearch && matchesStatus;
    }) || [];

  const handleEditAccount = (account: Account) => {
    setSelectedAccount(account);
    setIsEditModalOpen(true);
  };

  const handleToggleLock = (account: Account) => {
    setSelectedAccount(account);
    setIsLockModalOpen(true);
  };

  const handleLockModalSubmit = (data: {
    msisdn: string;
    reason?: string;
    otpCode: string;
    isLocking: boolean;
  }) => {
    toggleLockMutation.mutate(data);
  };

  const handleCloseAccount = (account: Account) => {
    if (account.status === "CLOSED") {
      alert("Account is already closed");
      return;
    }

    const reason = prompt("Enter reason for closing this account:");
    if (!reason) return; // User cancelled

    const confirmed = confirm(
      `Are you sure you want to close account ${account.msisdn}? This action cannot be undone and the account will be locked and marked as closed.`
    );
    if (!confirmed) return;

    closeAccountMutation.mutate({
      msisdn: account.msisdn,
      reason,
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "NAD",
    }).format(amount); // Amount is already in dollars from backend
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE":
        return "bg-green-100 text-green-800";
      case "LOCKED":
        return "bg-red-100 text-red-800";
      case "SUSPENDED":
        return "bg-yellow-100 text-yellow-800";
      case "CLOSED":
        return "bg-gray-100 text-gray-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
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
        Error loading accounts: {(error as Error).message}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Account Management
          </h1>
          <p className="text-gray-600">Manage individual MSISDN accounts</p>
        </div>
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2"
        >
          <Plus className="h-4 w-4" />
          <span>Add Account</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
          <input
            type="text"
            placeholder="Search by MSISDN or company name..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">All Status</option>
          <option value="ACTIVE">Active</option>
          <option value="LOCKED">Locked</option>
          <option value="SUSPENDED">Suspended</option>
          <option value="CLOSED">Closed</option>
        </select>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <Phone className="h-8 w-8 text-blue-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Total Accounts
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {accountsData?.length || 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <Unlock className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Active Accounts
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {accountsData?.filter((a) => a.status === "ACTIVE").length || 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <Lock className="h-8 w-8 text-red-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">
                Locked Accounts
              </p>
              <p className="text-2xl font-bold text-gray-900">
                {accountsData?.filter((a) => a.status === "LOCKED").length || 0}
              </p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <div className="flex items-center">
            <DollarSign className="h-8 w-8 text-green-600" />
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Total Balance</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(
                  accountsData?.reduce(
                    (sum, account) => sum + account.balance,
                    0
                  ) || 0
                )}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Accounts Table */}
      <div className="bg-white shadow overflow-hidden sm:rounded-lg">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Account
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Client
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Balance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Limits
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAccounts.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-4 text-center text-gray-500"
                  >
                    {searchTerm || statusFilter !== "all"
                      ? "No accounts match your filters."
                      : "No accounts found."}
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((account) => (
                  <tr key={account.msisdn} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Phone className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {account.msisdn}
                          </div>
                          <div className="text-sm text-gray-500">
                            Created:{" "}
                            {account.createdAt
                              ? new Date(account.createdAt).toLocaleDateString()
                              : "N/A"}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <Building2 className="h-5 w-5 text-gray-400 mr-3" />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {account.client?.companyName || "Unknown"}
                          </div>
                          <div className="text-sm text-gray-500">
                            ID: {account.clientId}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                        {account.accName || "Standard Account"}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {formatCurrency(account.balance)}
                      </div>
                      {/* {account.nBalance &&
                        account.balance <= account.nBalance && (
                          <div className="flex items-center text-xs text-orange-600">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Low balance
                          </div>
                        )} */}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                          account.status
                        )}`}
                      >
                        {account.status}
                      </span>
                      {account.status === "LOCKED" && account.lockMsg && (
                        <div className="text-xs text-gray-500 mt-1">
                          {account.lockMsg}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div>
                        {account.minTransAmount && (
                          <div>
                            Min: {formatCurrency(account.minTransAmount)}
                          </div>
                        )}
                        {account.maxTransAmount && (
                          <div>
                            Max: {formatCurrency(account.maxTransAmount)}
                          </div>
                        )}
                        {/* {account.nBalance && (
                          <div>
                            Notification: {formatCurrency(account.nBalance)}
                          </div>
                        )} */}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleToggleLock(account)}
                          className={`${
                            account.status === "LOCKED"
                              ? "text-green-600 hover:text-green-800"
                              : "text-red-600 hover:text-red-800"
                          }`}
                          title={
                            account.status === "LOCKED"
                              ? "Unlock account"
                              : "Lock account"
                          }
                        >
                          {account.status === "LOCKED" ? (
                            <Unlock className="h-4 w-4" />
                          ) : (
                            <Lock className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          onClick={() => handleEditAccount(account)}
                          className="text-blue-600 hover:text-blue-800"
                          title="Edit account"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        {account.status !== "CLOSED" && (
                          <button
                            onClick={() => handleCloseAccount(account)}
                            className="text-orange-600 hover:text-orange-800"
                            title="Close account"
                          >
                            <XCircle className="h-4 w-4" />
                          </button>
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

      {/* Create Account Modal */}
      {isCreateModalOpen && clientsData && (
        <CreateAccountModal
          isOpen={isCreateModalOpen}
          clients={clientsData}
          onClose={() => setIsCreateModalOpen(false)}
          onSubmit={(data) => createAccountMutation.mutate(data)}
          isLoading={createAccountMutation.isPending}
        />
      )}

      {/* Edit Account Modal */}
      {isEditModalOpen && selectedAccount && (
        <EditAccountModal
          isOpen={isEditModalOpen}
          account={selectedAccount}
          onClose={() => {
            setIsEditModalOpen(false);
            setSelectedAccount(null);
          }}
          onSubmit={(data) =>
            updateAccountMutation.mutate({
              msisdn: selectedAccount.msisdn,
              ...data,
            })
          }
          isLoading={updateAccountMutation.isPending}
        />
      )}

      {/* 🔒 SOAP-Integrated Account Lock/Unlock Modal */}
      <AccountLockModal
        isOpen={isLockModalOpen}
        account={selectedAccount}
        onClose={() => {
          setIsLockModalOpen(false);
          setSelectedAccount(null);
        }}
        onSubmit={handleLockModalSubmit}
        isLoading={toggleLockMutation.isPending}
      />
    </div>
  );
}

// Create Account Modal Component
interface CreateAccountModalProps {
  isOpen: boolean;
  clients: Client[];
  onClose: () => void;
  onSubmit: (data: Partial<Account>) => void;
  isLoading: boolean;
}

function CreateAccountModal({
  isOpen,
  clients,
  onClose,
  onSubmit,
  isLoading,
}: CreateAccountModalProps) {
  const [formData, setFormData] = useState<Partial<Account>>({
    msisdn: "",
    clientId: 0,
    accName: "",
    pin: "",
    balance: 0,
    userDetails: "",
    minTransAmount: 1.0, // $1.00
    maxTransAmount: 1000.0, // $1,000.00
    nBalance: 0, // notification threshold
    nMsisdn: "",
    nEmail: "",
    serviceName: "",
    paymentInterface: "",
  });

  const [generateMsisdn, setGenerateMsisdn] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Prepare the data with only existing database fields
    const submitData: any = {
      clientId: formData.clientId,
      accName: formData.accName,
      pin: formData.pin,
      balance: formData.balance || 0,
      userDetails: formData.userDetails,
      minTransAmount: formData.minTransAmount || 1.0,
      maxTransAmount: formData.maxTransAmount || 1000.0,
      nBalance: formData.nBalance,
      nMsisdn: formData.nMsisdn,
      nEmail: formData.nEmail,
      serviceName: formData.serviceName,
      paymentInterface: formData.paymentInterface,
      generateMsisdn,
    };

    // Only include msisdn if not auto-generating and it has a value
    if (!generateMsisdn && formData.msisdn) {
      submitData.msisdn = formData.msisdn;
    }

    console.log("Submitting account data:", submitData);
    onSubmit(submitData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Create New Account
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Auto-generate MSISDN toggle */}
            <div className="mb-4">
              <label className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  checked={generateMsisdn}
                  onChange={(e) => {
                    setGenerateMsisdn(e.target.checked);
                    // Clear manual MSISDN when auto-generate is enabled
                    if (e.target.checked) {
                      setFormData({ ...formData, msisdn: "" });
                    }
                  }}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <span className="text-sm font-medium text-gray-700">
                  Auto-generate unique MSISDN
                </span>
              </label>
              <p className="text-xs text-gray-500 mt-1">
                {generateMsisdn
                  ? "A unique MSISDN will be automatically generated (263XXXXXXXXX format)"
                  : "Manually enter the MSISDN for this account"}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* MSISDN Input - only show if not auto-generating */}
              {!generateMsisdn && (
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    MSISDN *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., 263777123456"
                    value={formData.msisdn}
                    onChange={(e) =>
                      setFormData({ ...formData, msisdn: e.target.value })
                    }
                    className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>
              )}

              {/* Client Selection */}
              <div className={generateMsisdn ? "md:col-span-2" : ""}>
                <label className="block text-sm font-medium text-gray-700">
                  Client *
                </label>
                <select
                  required
                  value={formData.clientId}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      clientId: parseInt(e.target.value),
                    })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value={0}>Select a client</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.companyName}
                    </option>
                  ))}
                </select>
              </div>

              {/* Account Name */}
              <div className={generateMsisdn ? "md:col-span-2" : ""}>
                <label className="block text-sm font-medium text-gray-700">
                  Account Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Main Business Account"
                  value={formData.accName}
                  onChange={(e) =>
                    setFormData({ ...formData, accName: e.target.value })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* User Details */}
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700">
                  Account Description
                </label>
                <textarea
                  placeholder="Additional details about this account..."
                  value={formData.userDetails}
                  onChange={(e) =>
                    setFormData({ ...formData, userDetails: e.target.value })
                  }
                  rows={2}
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* PIN */}
              <div className={generateMsisdn ? "" : "md:col-start-1"}>
                <label className="block text-sm font-medium text-gray-700">
                  PIN *
                </label>
                <input
                  type="password"
                  required
                  value={formData.pin}
                  onChange={(e) =>
                    setFormData({ ...formData, pin: e.target.value })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Initial Balance */}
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
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Min Transaction ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.minTransAmount || 0}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      minTransAmount: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Max Transaction ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={formData.maxTransAmount || 0}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maxTransAmount: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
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

// Edit Account Modal Component
interface EditAccountModalProps {
  isOpen: boolean;
  account: Account;
  onClose: () => void;
  onSubmit: (data: Partial<Account> & { oldPin?: string }) => void;
  isLoading: boolean;
}

function EditAccountModal({
  isOpen,
  account,
  onClose,
  onSubmit,
  isLoading,
}: EditAccountModalProps) {
  const [formData, setFormData] = useState<Partial<Account>>({
    accName: account.accName,
    userDetails: account.userDetails,
    minTransAmount: account.minTransAmount,
    maxTransAmount: account.maxTransAmount,
  });
  const [pinData, setPinData] = useState({
    oldPin: "",
    newPin: "",
    confirmPin: "",
  });
  const [changingPin, setChangingPin] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const submitData: Partial<Account> & { oldPin?: string } = { ...formData };

    // Add PIN data if changing PIN
    if (changingPin && pinData.newPin) {
      if (pinData.newPin !== pinData.confirmPin) {
        alert("New PINs don't match");
        return;
      }
      if (pinData.newPin.length < 4) {
        alert("PIN must be at least 4 characters");
        return;
      }
      submitData.pin = pinData.newPin;
      submitData.oldPin = pinData.oldPin;
    }

    onSubmit(submitData);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
        <div className="mt-3">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Edit Account: {account.msisdn}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Account Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Account Name
              </label>
              <input
                type="text"
                value={formData.accName || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    accName: e.target.value,
                  })
                }
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter account name"
              />
            </div>

            {/* Account Description */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Account Description
              </label>
              <textarea
                value={formData.userDetails || ""}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    userDetails: e.target.value,
                  })
                }
                rows={3}
                className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                placeholder="Enter account description"
              />
            </div>

            {/* PIN Change Section */}
            <div className="border rounded-lg p-4 bg-gray-50">
              <div className="flex items-center justify-between mb-3">
                <label className="block text-sm font-medium text-gray-700">
                  Change PIN
                </label>
                <button
                  type="button"
                  onClick={() => setChangingPin(!changingPin)}
                  className="text-sm text-blue-600 hover:text-blue-800"
                >
                  {changingPin ? "Cancel PIN Change" : "Change PIN"}
                </button>
              </div>

              {changingPin && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      Current PIN
                    </label>
                    <input
                      type="password"
                      value={pinData.oldPin}
                      onChange={(e) =>
                        setPinData({ ...pinData, oldPin: e.target.value })
                      }
                      className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Enter current PIN"
                      required={changingPin}
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        New PIN
                      </label>
                      <input
                        type="password"
                        value={pinData.newPin}
                        onChange={(e) =>
                          setPinData({ ...pinData, newPin: e.target.value })
                        }
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Enter new PIN"
                        minLength={4}
                        required={changingPin}
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700">
                        Confirm New PIN
                      </label>
                      <input
                        type="password"
                        value={pinData.confirmPin}
                        onChange={(e) =>
                          setPinData({ ...pinData, confirmPin: e.target.value })
                        }
                        className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        placeholder="Confirm new PIN"
                        minLength={4}
                        required={changingPin}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Transaction Limits */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Min Transaction ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.minTransAmount || 0}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      minTransAmount: parseFloat(e.target.value || "0") || 0,
                    })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0.00"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Max Transaction ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formData.maxTransAmount || 0}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maxTransAmount: parseFloat(e.target.value || "0") || 0,
                    })
                  }
                  className="mt-1 block w-full border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="0.00"
                />
              </div>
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
