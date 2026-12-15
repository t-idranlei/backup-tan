import React from "react";
import AuthenticatedLayout from "../../Layouts/AuthenticatedLayout";
import { PageProps } from "../../types";
import { router } from "@inertiajs/react";
import {
    AlertCircle,
    AppWindow,
    CheckCircle,
    Clock,
    KeyRound,
    Plus,
    Shield,
    UserPlus,
    Users,
    XCircle,
} from "lucide-react";

export interface Application {
    id: number;
    name: string;
    slug: string;
    is_active: boolean;
}

export interface RecentUser {
    id: number;
    name: string;
    email: string;
}

export interface RoleWithCount {
    id: number;
    name: string;
    slug: string;
    users_count: number;
}

export interface PendingRequest {
    id: number;
    user: string;
    application: string;
    status: string;
    created_at: string;
}

interface DashboardStats {
    total_applications: number;
    total_users: number;
    total_roles: number;
    pending_requests: number;
    applications: Application[];
    recent_users: RecentUser[];
    roles_with_count: RoleWithCount[];
    pending_requests_list: PendingRequest[];
}

interface DashboardProps extends PageProps {
    stats?: DashboardStats;
}

export default function Dashboard({ auth, stats }: DashboardProps) {
    const quickActions = [
        {
            label: "Create Application",
            href: "/core/applications/create",
            icon: <Plus size={16} />,
        },
        {
            label: "Add User",
            href: "/core/users/create",
            icon: <UserPlus size={16} />,
        },
        {
            label: "Create Role",
            href: "/core/roles/create",
            icon: <KeyRound size={16} />,
        },
        {
            label: "Manage Access Requests",
            href: "/core/access-requests",
            icon: <AlertCircle size={16} />,
        },
    ];

    return (
        <AuthenticatedLayout auth={auth}>
            <div className="flex flex-wrap gap-3 mb-6">
                {quickActions.map((action) => (
                    <button
                        key={action.label}
                        onClick={() => router.get(action.href)}
                        className="flex items-center gap-2 bg-white border border-gray-200 px-4 py-2 rounded-lg text-sm hover:bg-gray-50 shadow-sm"
                    >
                        {action.icon}
                        {action.label}
                    </button>
                ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
                <div className="bg-white rounded-lg shadow p-4 sm:p-6 flex items-center gap-4">
                    <div className="bg-blue-100 p-3 rounded-full">
                        <AppWindow className="text-blue-600" size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500">Applications</p>
                        <p className="text-2xl font-bold">{stats?.total_applications || 0}</p>
                        <p className="text-xs text-gray-400">{stats?.applications?.filter(a => a.is_active).length || 0} Active Applications</p>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-4 sm:p-6 flex items-center gap-4">
                    <div className="bg-green-100 p-3 rounded-full">
                        <Users className="text-green-600" size={24} />
                    </div>

                    <div>
                        <p className="text-sm text-gray-500">Users</p>
                        <p className="text-2xl font-bold">{stats?.total_users || 0}</p>
                        <p className="text-xs text-gray-400">{stats?.recent_users?.slice(0,3).map(u => u.name).join(', ') || 'No Recent Users'} </p>
                    </div>
                    
                </div>

                <div className="bg-white rounded-lg shadow p-4 sm:p-6 flex items-center gap-4">
                    <div className="bg-purple-100 p-3 rounded-full">
                        <KeyRound className="text-purple-600" size={24} />
                    </div>
                    <div>
                        <p className="text-sm text-gray-500">Roles</p>
                        <p className="text-2xl font-bold">{stats?.total_roles || 0}</p>
                        <p className="text-xs text-gray-400">Available Roles </p>
                    </div>
                </div>

                <div className="bg-white rounded-lg shadow p-4 sm:p-6 flex items-center gap-4">
                    <div className="bg-yellow-100 p-3 rounded-full">
                        <Clock className="text-yellow-600" size={24} />
                    </div>
                        <div>
                        <p className="text-sm text-gray-500">Pending Requests</p>
                        <p className="text-2xl font-bold">{stats?.pending_requests || 0}</p>
                        <p className="text-xs text-gray-400">{stats?.pending_requests === 1 ? 'Pending Approval' : 'Pending Approvals'} </p>
                    </div>
                    
                </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4 sm:p-6 mb-4 sm:mb-6">
                <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
                    <AppWindow size={18} />
                    Applications
                </h3>
                <div className="flex flex-wrap gap-2">
                    {stats?.applications?.map((app: Application) => (
                        <span
                            key={app.id}
                            className={`px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm flex items-center gap-1 sm:gap-2 ${
                                app.is_active
                                    ? "bg-green-100 text-green-700"
                                    : "bg-red-100 text-red-700"
                            }`}
                        >
                            {app.is_active ? (
                                <CheckCircle size={12} />
                            ) : (
                                <XCircle size={12} />
                            )}
                            {app.name}
                        </span>
                    ))}
                </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4 sm:p-6 mb-4 sm:mb-6">
                <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
                    <Users size={18} />
                    Recent Users
                </h3>
                <div className="flex flex-wrap gap-2">
                    {stats?.recent_users
                        ?.slice(0, 5)
                        .map((user: RecentUser) => (
                            <span
                                key={user.id}
                                className="bg-gray-100 px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm flex items-center gap-2"
                            >
                                <div className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[10px]">
                                    {user.name.charAt(0).toUpperCase()}
                                </div>
                                {user.name}
                            </span>
                        ))}
                    {(!stats?.recent_users ||
                        stats.recent_users.length === 0) && (
                        <span className="text-gray-400 text-xs sm:text-sm">
                            No recent users
                        </span>
                    )}
                </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4 sm:p-6 mb-4 sm:mb-6">
                <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
                    <KeyRound size={18} />
                    Roles & Assignments
                </h3>
                <div className="flex flex-wrap gap-2">
                    {stats?.roles_with_count?.map((role: RoleWithCount) => (
                        <span
                            key={role.id}
                            className="bg-purple-50 border border-purple-200 px-2 sm:px-3 py-1 rounded-full text-xs sm:text-sm flex items-center gap-1 sm:gap-2"
                        >
                            <Shield className="w-3 h-3 text-purple-600" />
                            {role.name}
                            <span className="bg-purple-200 text-purple-700 px-1.5 sm:px-2 py-0.5 rounded-full text-[10px] sm:text-xs">
                                {role.users_count}
                            </span>
                        </span>
                    ))}
                    {(!stats?.roles_with_count ||
                        stats.roles_with_count.length === 0) && (
                        <span className="text-gray-400 text-xs sm:text-sm">
                            No roles
                        </span>
                    )}
                </div>
            </div>

            <div className="bg-white rounded-lg shadow p-4 sm:p-6">
                <h3 className="text-base sm:text-lg font-semibold mb-3 sm:mb-4 flex items-center gap-2">
                    <AlertCircle size={18} />
                    Pending Requests
                </h3>
                {stats?.pending_requests_list &&
                stats.pending_requests_list.length > 0 ? (
                    <div className="space-y-2">
                        {stats.pending_requests_list
                            .slice(0, 5)
                            .map((req: PendingRequest) => (
                                <div
                                    key={req.id}
                                    className="flex flex-col sm:flex-row sm:items-center justify-between border-b pb-2 gap-1 sm:gap-0"
                                >
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full bg-yellow-500" />
                                        <p className="text-sm font-medium">
                                            {req.user}
                                        </p>
                                        <p className="text-xs text-gray-500 hidden sm:inline">
                                            · {req.application}
                                        </p>
                                    </div>
                                    <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-full text-xs self-start sm:self-auto">
                                        {req.status}
                                    </span>
                                </div>
                            ))}
                    </div>
                ) : (
                    <div className="flex items-center gap-2 text-green-600 text-sm">
                        <CheckCircle size={18} />
                        All clear — no pending requests
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
