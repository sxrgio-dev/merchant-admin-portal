import React, { useState } from "react";
import { X, Lock, Unlock, AlertCircle, Smartphone } from "lucide-react";
import { Account } from "../types";
import { api } from "../lib/api";

interface AccountLockModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: Account | null;
  onSubmit: (data: {
    msisdn: string;
    reason?: string;
    otpCode: string;
    isLocking: boolean;
  }) => void;
  isLoading: boolean;
}

export default function AccountLockModal({
  isOpen,
  onClose,
  account,
  onSubmit,
  isLoading,
}: AccountLockModalProps) {
  const [reason, setReason] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [error, setError] = useState("");
  const [isLoadingOTP, setIsLoadingOTP] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const [otpMessage, setOtpMessage] = useState("");

  if (!isOpen || !account) return null;

  const isLocked = account.status === "LOCKED";
  const isLocking = !isLocked;

  const handleRequestOTP = async () => {
    setIsLoadingOTP(true);
    setError("");
    setOtpMessage("");

    try {
      const action = isLocking ? "lock_account" : "lock_account"; // Both use the same action for now
      const response = await api.requestOTP(action);

      if (response.ok) {
        const data = await response.json();
        setOtpRequested(true);
        setOtpMessage(
          "✅ OTP sent to your email! Check your inbox for the 6-digit code."
        );
        console.log("OTP generated:", data.code); // For development
      } else {
        const errorData = await response.json();
        setError(errorData.error || "Failed to generate OTP");
      }
    } catch (error) {
      console.error("OTP request error:", error);
      setError("Failed to request OTP. Please try again.");
    } finally {
      setIsLoadingOTP(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!otpCode || otpCode.length !== 6) {
      setError("Please enter a valid 6-digit OTP code");
      return;
    }

    if (isLocking && !reason.trim()) {
      setError("Please provide a reason for locking the account");
      return;
    }

    onSubmit({
      msisdn: account.msisdn,
      reason: isLocking ? reason.trim() : undefined,
      otpCode: otpCode.trim(),
      isLocking,
    });
  };

  const handleClose = () => {
    setReason("");
    setOtpCode("");
    setError("");
    setOtpRequested(false);
    setOtpMessage("");
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold flex items-center gap-2">
            {isLocking ? (
              <>
                <Lock className="w-5 h-5 text-red-500" />
                Lock Account
              </>
            ) : (
              <>
                <Unlock className="w-5 h-5 text-green-500" />
                Unlock Account
              </>
            )}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600"
            disabled={isLoading}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <div className="text-sm text-gray-600">Account</div>
          <div className="font-medium">{account.msisdn}</div>
          <div className="text-sm text-gray-600">
            {account.client?.companyName || "Unknown Client"}
          </div>
          <div className="text-sm">
            Current Status:
            <span
              className={`ml-1 font-medium ${
                account.status === "LOCKED"
                  ? "text-red-600"
                  : account.status === "ACTIVE"
                  ? "text-green-600"
                  : "text-gray-600"
              }`}
            >
              {account.status}
            </span>
          </div>
          {account.status === "LOCKED" && account.lockMsg && (
            <div className="text-sm text-red-600 mt-1">
              Reason: {account.lockMsg}
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isLocking && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reason for Locking *
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Enter the reason for locking this account..."
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                required={isLocking}
                disabled={isLoading}
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              OTP Code *
            </label>
            <div className="space-y-3">
              <input
                type="text"
                value={otpCode}
                onChange={(e) =>
                  setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter 6-digit OTP"
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-lg tracking-widest"
                maxLength={6}
                required
                disabled={isLoading}
              />

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleRequestOTP}
                  disabled={isLoadingOTP || isLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Smartphone className="w-4 h-4" />
                  {isLoadingOTP ? "Generating..." : "Request OTP"}
                </button>

                {otpRequested && (
                  <span className="text-sm text-green-600 font-medium">
                    ✓ OTP Generated
                  </span>
                )}
              </div>

              <div className="text-xs text-gray-500">
                {otpMessage ||
                  "Click 'Request OTP' to generate a new authentication code"}
              </div>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`flex-1 px-4 py-2 text-white rounded-lg disabled:opacity-50 ${
                isLocking
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-green-600 hover:bg-green-700"
              }`}
              disabled={isLoading}
            >
              {isLoading ? (
                <div className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Processing...
                </div>
              ) : (
                `${isLocking ? "Lock" : "Unlock"} Account`
              )}
            </button>
          </div>
        </form>

        <div className="mt-4 p-3 bg-blue-50 rounded-lg">
          <div className="text-xs text-blue-800">
            <div className="font-medium mb-1">🌐 SOAP Integration</div>
            This action will be processed through Merchant's SOAP service before
            updating the database.
            {isLocking
              ? " The account will be locked in Merchant first."
              : " The account will be unlocked in Merchant first."}
          </div>
        </div>
      </div>
    </div>
  );
}
