import { Bell, LogOut, User } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

export function Header() {
  const { profile, signOut } = useAuth();

  const handleSignOut = async () => {
    try {
      console.log("Header sign out clicked");
      await signOut();
    } catch (error) {
      console.error("Header sign out failed:", error);
    }
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200">
      <div className="px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Super Admin Portal
            </h1>
            <p className="text-sm text-gray-500">
              Manage clients, accounts, and transactions
            </p>
          </div>

          <div className="flex items-center space-x-4">
            <button className="p-2 text-gray-400 hover:text-gray-600 transition-colors">
              <Bell className="h-5 w-5" />
            </button>

            <div className="flex items-center space-x-3">
              <div className="text-right">
                <p className="text-sm font-medium text-gray-900">
                  {profile?.fullName}
                </p>
                <p className="text-xs text-gray-500 capitalize">
                  {profile?.role?.replace("_", " ")}
                </p>
              </div>
              <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                <User className="h-4 w-4 text-blue-600" />
              </div>
            </div>

            <button
              onClick={handleSignOut}
              className="p-2 text-gray-400 hover:text-red-600 transition-colors"
              title="Sign Out"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
