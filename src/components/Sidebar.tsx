import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building,
  Settings,
  UserCheck,
  FileText,
  AlertCircle,
  Phone,
  Shield,
  ArrowRightLeft,
  PhoneCall,
  Newspaper,
} from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

const navigation = [
  {
    name: "Dashboard",
    href: "/",
    icon: LayoutDashboard,
    roles: ["super_admin", "admin"],
  },
  {
    name: "Clients",
    href: "/clients",
    icon: Building,
    roles: ["super_admin", "admin"],
  },
  {
    name: "Accounts",
    href: "/accounts",
    icon: Phone,
    roles: ["super_admin", "admin"],
  },
  {
    name: "Transactions",
    href: "/transactions",
    icon: ArrowRightLeft,
    roles: ["super_admin", "admin"],
  },
  {
    name: "Token List",
    href: "/tokens",
    icon: Newspaper,
    roles: ["super_admin", "admin"],
  },
  {
    name: "Airtime List",
    href: "/airtime",
    icon: PhoneCall,
    roles: ["super_admin", "admin"],
  },
  {
    name: "Admin Panel",
    href: "/admin-panel",
    icon: Shield,
    roles: ["super_admin"],
  },
  {
    name: "Users",
    href: "/users",
    icon: UserCheck,
    roles: ["super_admin"],
  },
  {
    name: "Audit Logs",
    href: "/audit-logs",
    icon: FileText,
    roles: ["super_admin"],
  },
  {
    name: "Error Logs",
    href: "/error-logs",
    icon: AlertCircle,
    roles: ["super_admin"],
  },
];

export function Sidebar() {
  const { profile } = useAuth();

  const filteredNavigation = navigation.filter((item) =>
    item.roles.includes(profile?.role || "admin")
  );

  return (
    <div className="w-64 bg-white shadow-sm border-r border-gray-200 flex flex-col">
      <div className="flex-1">
        <div className="px-6 py-8">
          <div className="flex items-center">
            <Settings className="h-8 w-8 text-blue-600" />
            <span className="ml-2 text-xl font-bold text-gray-900">
              AdminPortal
            </span>
          </div>
        </div>

        <nav className="mt-8 px-4 space-y-1">
          {filteredNavigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              className={({ isActive }) =>
                `group flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all duration-200 ${
                  isActive
                    ? "bg-blue-50 text-blue-700 shadow-sm"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                }`
              }
            >
              <item.icon
                className="mr-3 h-5 w-5 flex-shrink-0"
                aria-hidden="true"
              />
              {item.name}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
              <Users className="h-4 w-4 text-blue-600" />
            </div>
          </div>
          <div className="ml-3 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {profile?.fullName}
            </p>
            <p className="text-xs text-gray-500 capitalize">
              {profile?.role?.replace("_", " ")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
