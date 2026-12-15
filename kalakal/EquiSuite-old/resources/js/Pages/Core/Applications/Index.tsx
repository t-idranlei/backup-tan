import AuthenticatedLayout from "@/Layouts/AuthenticatedLayout";
import { PageProps } from "@/types";
import { Link } from "@inertiajs/react";
import {
    Edit,
    Eye,
    Plus,
    Search,
    Settings,
    Users,
    FileText,
    ClipboardList,
    Wallet,
    User,
    Home,
    ShoppingCart,
    ClipboardCheck,
    Filter,
    TrendingUp,
    ShieldUser,
    UserShield,
} from "lucide-react";
import React, { useState } from "react";

interface Application {
    id: number;
    application_name: string;
    description: string | null;
    slug: string;
    path: string | null;
    icon: string | null;
    app_manager_id: number;
    approval_department: string | null;
    approval_eid: string | null;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

interface ApplicationProps extends PageProps {
    applications: Application[];
}

const iconMap: Record<string, any> = {
    Users: Users,
    FileText: FileText,
    ClipboardList: ClipboardList,
    Settings: Settings,
    User: User,
    Home: Home,
    ShoppingCart: ShoppingCart,
    Wallet: Wallet,
    ClipboardCheck: ClipboardCheck,
};

export default function Index({ auth, applications }: ApplicationProps) {
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<
        "all" | "active" | "inactive"
    >("all");

    const filteredApplications = applications.filter((app) => {
        const matchesSearch =
            app.application_name
                .toLowerCase()
                .includes(searchTerm.toLowerCase()) ||
            (app.description &&
                app.description
                    .toLowerCase()
                    .includes(searchTerm.toLowerCase()));

        const matchesStatus =
            statusFilter === "all" ||
            (statusFilter === "active" && app.is_active) ||
            (statusFilter === "inactive" && !app.is_active);

        return matchesSearch && matchesStatus;
    });

    const getIcon = (iconName: string | null) => {
        if (!iconName || !iconMap[iconName]) {
            return <span className="text-2xl">📱</span>;
        }
        const IconComponent = iconMap[iconName];
        return (
            <IconComponent
                className="w-6 h-6 text-gray-600 dark:text-gray-300"
                size={24}
            />
        );
    };

    return (
        <AuthenticatedLayout auth={auth}>
            <div className="equisuite-page-header">
                <div className="equisuite-page-title">
                    <h1>Applications</h1>
                    <p className="equisuite-page-subtitle">
                        {applications.filter((a) => a.is_active).length} active
                        applications
                    </p>
                </div>
                <Link
                    href="/applications/create"
                    className="equisuite-btn-primary equisuite-btn-sm"
                >
                    <Plus size={16} /> Create Application
                </Link>
            </div>

            <div className="equisuite-search-filter-bar">
                <div className="equisuite-search-input-wide">
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search Applications..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="equisuite-filter-group">
                    <button
                        onClick={() => setStatusFilter("all")}
                        className={`equisuite-filter-btn ${statusFilter === "all" ? "active" : ""}`}
                    >
                        All
                    </button>
                    <button
                        onClick={() => setStatusFilter("active")}
                        className={`equisuite-filter-btn ${statusFilter === "active" ? "active" : ""}`}
                    >
                        Active
                    </button>
                    <button
                        onClick={() => setStatusFilter("inactive")}
                        className={`equisuite-filter-btn ${statusFilter === "inactive" ? "active" : ""}`}
                    >
                        Inactive
                    </button>
                </div>
            </div>

            <div className="equisuite-applications-grid-3">
                {filteredApplications.length > 0 ? (
                    filteredApplications.map((app) => (
                        <div
                            key={app.id}
                            className="equisuite-application-card"
                        >
                            <div className="equisuite-application-header">
                                <div className="equisuite-application-icon">
                                    {getIcon(app.icon)}
                                </div>
                                <div className="equisuite-application-info">
                                    <h3 className="equisuite-application-name">
                                        {app.application_name}
                                    </h3>
                                    <span
                                        className={`equisuite-application-status ${app.is_active ? "active" : "inactive"}`}
                                    >
                                        {app.is_active ? "Active" : "Inactive"}
                                    </span>
                                </div>
                            </div>

                            <p className="equisuite-application-desc">
                                {app.description || "No description"}
                            </p>

                            <div className="equisuite-application-stats">
                                <div className="equisuite-stat-item">
                                    <User size={14} />
                                    <span>0 users with access</span>
                                </div>
                                {app.approval_department && (
                                    <div className="equisuite-stat-item">
                                        <Settings size={14} />
                                        <span>{app.approval_department}</span>
                                    </div>
                                )}
                            </div>

                            <div className="equisuite-application-actions">
                                <Link
                                    href={`/applications/${app.id}`}
                                    className="equisuite-btn-outline equisuite-btn-sm"
                                >
                                    <Eye size={14} /> View
                                </Link>
                                <Link
                                    href={`/applications/${app.id}/edit`}
                                    className="equisuite-btn-outline equisuite-btn-sm"
                                >
                                    <Edit size={14} /> Edit
                                </Link>
                                <button className="equisuite-btn-primary equisuite-btn-sm">
                                    <UserShield size={14} /> Manage Access
                                </button>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="equisuite-empty-state">
                        <p>No applications found</p>
                        <Link
                            href="/applications/create"
                            className="equisuite-btn-primary"
                        >
                            Create your first application
                        </Link>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
