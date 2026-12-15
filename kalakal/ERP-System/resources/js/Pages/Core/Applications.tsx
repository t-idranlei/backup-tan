import React from "react";
import AuthenticatedLayout from "../../Layouts/AuthenticatedLayout";
import { Application, PageProps, Paginated } from "../../types";
import {
    Activity,
    AppWindow,
    BarChart3,
    Briefcase,
    ClipboardList,
    Coins,
    Edit,
    Eye,
    FileText,
    FolderOpen,
    KeyRound,
    LayoutDashboard,
    Plus,
    Settings,
    Shield,
    Trash2,
    UserPlus,
    Users,
    Wallet,
} from "lucide-react";
import { router } from "@inertiajs/react";

interface ApplicationsProps extends PageProps {
    applications: Paginated<Application>;
}

export default function Applications({ auth, applications }: ApplicationsProps) {
    const appList = applications?.data ?? [];

    const iconMap: Record<string, React.ReactNode> = {
        AppWindow: <AppWindow size={48} className="text-blue-600" />,
        Users: <Users size={48} className="text-blue-600" />,
        Settings: <Settings size={48} className="text-blue-600" />,
        Briefcase: <Briefcase size={48} className="text-blue-600" />,
        FileText: <FileText size={48} className="text-blue-600" />,
        ClipboardList: <ClipboardList size={48} className="text-blue-600" />,
        LayoutDashboard: <LayoutDashboard size={48} className="text-blue-600" />,
        KeyRound: <KeyRound size={48} className="text-blue-600" />,
        UserPlus: <UserPlus size={40} className="text-blue-600" />,
        Coins: <Coins size={40} className="text-blue-600" />,
        Wallet: <Wallet size={40} className="text-blue-600" />,
        Activity: <Activity size={40} className="text-blue-600" />,
        BarChart3: <BarChart3 size={40} className="text-blue-600" />,
        FolderOpen: <FolderOpen size={40} className="text-blue-600" />,
        Shield: <Shield size={40} className="text-blue-600" />,
    };

    return (
        <AuthenticatedLayout auth={auth}>
            <div className="flex justify-between items-center mb-4">
                <h1 className="text-2xl font-bold text-[#1e3a5f]">Applications</h1>
                <button
                    onClick={() => router.get("/core/applications/create")}
                    className="bg-[#2563EB] text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                    <Plus size={18} />
                    New Application
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {appList.map((app) => (
                    <div key={app.id} className="bg-white rounded-lg shadow p-6">
                        <div className="text-blue-600 mb-2">
                            {iconMap[app.icon || "AppWindow"] || (
                                <AppWindow size={40} className="text-blue-600" />
                            )}
                        </div>
                        <h3 className="text-xl font-bold">{app.name}</h3>
                        <p className="text-gray-600 text-sm mt-1">
                            {app.description}
                        </p>
                        <div className="mt-4 flex items-center gap-2">
                            <span
                                className={`text-xs px-2 py-1 rounded ${app.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                            >
                                {app.is_active ? "Active" : "Inactive"}
                            </span>
                        </div>
                        <div className="mt-4 flex gap-3">
                            <button
                                onClick={() =>
                                    router.get(`/core/applications/${app.id}`)
                                }
                                className="text-blue-600 hover:text-blue-800"
                                title="View"
                            >
                                <Eye size={18} />
                            </button>
                            <button
                                onClick={() =>
                                    router.get(
                                        `/core/applications/${app.id}/edit`,
                                    )
                                }
                                className="text-yellow-600 hover:text-yellow-800"
                                title="Edit"
                            >
                                <Edit size={18} />
                            </button>
                            <button
                                onClick={() => {
                                    if (confirm(`Delete "${app.name}"?`)) {
                                        router.delete(
                                            `/core/applications/${app.id}`,
                                        );
                                    }
                                }}
                                className="text-red-600 hover:text-red-800"
                                title="Delete"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    </div>
                ))}
                {appList.length === 0 && (
                    <div className="col-span-full text-center py-12 text-gray-400">
                        No applications yet. Create your first application.
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
