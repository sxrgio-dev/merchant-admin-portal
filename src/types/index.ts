export interface User {
  id: string;
  email: string;
  fullName?: string;
  phone?: string;
  role: 'super_admin' | 'admin';
  mfaEnabled: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastLoginAt?: string;
}

// New separated client-account structure
export interface Client {
  id: number;
  companyName: string;
  contactPerson?: string;
  businessType?: string;
  registrationNumber?: string;
  address?: string;
  city?: string;
  country?: string;
  email?: string;
  phone?: string;
  website?: string;
  status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
  creditLimit?: number; // in cents
  isDeleted: boolean;
  createdAt?: string;
  lastModified?: string;
  notes?: string;
  // Relationship
  accounts?: Account[];
}

export interface Account {
  msisdn: string; // Primary key - phone number
  clientId: number; // Foreign key to Client
  accName?: string; // Human-readable account name
  balance: number; // in cents
  status: 'ACTIVE' | 'LOCKED' | 'CLOSED'; // Derived from lockAcc and isClosed
  pin?: string;
  userDetails?: string; // Account description/notes
  // Lock-related fields
  lockAcc: number; // 0-unlocked, 1-locked (from database)
  lockMsg?: string; // Lock reason
  lockDate?: string;
  lockBy?: string;
  // Closure-related fields
  isClosed?: boolean;
  closedAt?: string;
  closedBy?: string;
  // Transaction limits
  minTransAmount?: number; // in cents
  maxTransAmount?: number; // in cents
  // Notification settings
  nBalance?: number; // notification threshold in cents
  nMsisdn?: string; // notification phone number
  nEmail?: string; // notification email
  notified?: number;
  // System fields
  serviceName?: string;
  paymentInterface?: string;
  settings?: string;
  access?: number;
  sfee?: number;
  ftpFilesDir?: string;
  mcAccount?: string;
  remoteIP?: string;
  lastTransactionDate?: string;
  createdAt?: string;
  updatedAt?: string;
  lastModified?: string;
  // Relationship
  client?: Client;
  transactions?: Transaction[];
}

export interface AdminAccount {
  id: number;
  accountName: string;
  accountType: 'SYSTEM' | 'RESERVE' | 'OPERATIONAL' | 'SETTLEMENT';
  balance: number; // in cents
  description?: string;
  isActive: boolean;
  isLocked?: boolean;
  isClosed?: boolean;
  lockReason?: string;
  closeReason?: string;
  lockedAt?: string;
  lockedBy?: string;
  closedAt?: string;
  closedBy?: string;
  adminUserId?: string; // Link to admin user
  adminUser?: User; // Populated admin user info
  createdAt?: string;
  lastModified?: string;
}

// Legacy interface for backward compatibility
export interface PPDAgent {
  msisdn: string; // Primary key from Supabase schema - account identifier
  phoneNumber?: string; // Separate contact phone number
  pin?: string;
  remoteIP?: string;
  balance: number; // in cents
  serviceName?: string;
  paymentInterface?: string;
  dt?: string;
  settings?: string;
  access?: number;
  userDetails?: string;
  companyName?: string;
  sfee?: number;
  lastModified?: string;
  mcAccount?: string;
  ftpFilesDir?: string;
  address?: string; // Dedicated address field
  lockAcc: number; // 0-unlocked, 1-locked
  lockMsg?: string;
  lockDate?: string;
  lockBy?: string;
  nBalance?: number; // notification threshold in cents
  nMsisdn?: string;
  nEmail?: string;
  notified?: number;
  minTransAmount?: number; // in cents
  maxTransAmount?: number; // credit limit in cents
}

export interface Transaction {
  id: number;
  type: 'CREDIT' | 'DEBIT' | 'TRANSFER';
  fromAccountType: 'CLIENT' | 'ADMIN' | 'EXTERNAL';
  fromAccountId: string | null;
  toAccountType: 'CLIENT' | 'ADMIN' | 'EXTERNAL';
  toAccountId: string | null;
  amount: number; // in cents
  balanceBefore: number; // in cents
  balanceAfter: number; // in cents
  reference: string;
  description?: string;
  interface: 'ADMIN_PANEL' | 'CLIENT_APP' | 'SOAP_API' | 'MOBILE_APP';
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  processedBy?: string;
  createdAt?: string;
  completedAt?: string;
  metadata?: string; // JSON string with additional details
  // Parsed metadata for convenience
  parsedMetadata?: {
    adminAccountId?: number;
    adminAccountName?: string;
    externalProvider?: string;
    externalTransactionId?: string;
    toAccountBalanceBefore?: number;
    toAccountBalanceAfter?: number;
    processedByUser?: string;
  };
}

export interface TransactionWithAgent extends Transaction {
  agent?: PPDAgent;
}

export interface DashboardOverview {
  totals: {
    clients: number;
    users: number;
    lockedAccounts: number;
    totalBalance: number; // in cents
  };
  monthly: {
    credits: {
      amount: number; // in cents
      count: number;
    };
    debits: {
      amount: number; // in cents
      count: number;
    };
  };
  daily: {
    credits: {
      amount: number; // in cents
      count: number;
    };
    debits: {
      amount: number; // in cents
      count: number;
    };
  };
}

export interface ChartData {
  date: string;
  credits: number; // in cents
  debits: number; // in cents
  creditCount: number;
  debitCount: number;
}

export interface RecentActivity {
  id: string;
  type: 'credit' | 'debit';
  amount: number; // in cents
  userId?: string; // for debit transactions
  trTo?: string; // for credit transactions
  msisdn: string; // derived field
  companyName?: string | null;
  timestamp: string;
  reference: string;
  ref?: string; // for credit transactions
  transId?: string; // for debit transactions
}

export interface TopClient {
  msisdn: string;
  companyName: string | null;
  userDetails: string | null;
  balance: number; // in cents
  totalTransactionVolume: number; // in cents
  transactionCount: number;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface APIResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}

export interface CreateClientRequest {
  msisdn: string;
  pin: string;
  companyName?: string;
  userDetails?: string;
  serviceName?: string;
  settings?: string;
  nEmail?: string;
  nMsisdn?: string;
  address?: string; // Dedicated address field
  minTransAmount?: number; // in cents
  maxTransAmount?: number; // credit limit in cents
}

export interface UpdateClientRequest extends Partial<CreateClientRequest> { }

export interface TransactionRequest {
  msisdn: string;
  amount: number; // in cents
  action: 'credit' | 'debit';
  network?: string; // for debit transactions
  reference?: string;
  adminNote?: string;
  otpToken: string;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  fullName: string;
  role: 'super_admin' | 'admin';
}

export interface UpdateUserRequest {
  fullName?: string;
  role?: 'super_admin' | 'admin';
  mfaEnabled?: boolean;
}

export interface SignInRequest {
  email: string;
  password: string;
}

export interface SignInResponse {
  user: User;
  session: {
    access_token: string;
    refresh_token: string;
    expires_at: number;
  };
}

export interface OTPRequest {
  action: 'login' | 'debit' | 'credit' | 'lock_account';
}

export interface VerifyOTPRequest {
  code: string;
  action: 'login' | 'debit' | 'credit' | 'lock_account';
}
