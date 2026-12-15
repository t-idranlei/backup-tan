import React from "react";
import AuthenticatedLayout from "../Layouts/AuthenticatedLayout";
import { PageProps } from "../types";
import { Plus, UserPlus, Check, X, ChevronLeft, ChevronRight, Eye } from "lucide-react";

interface DashboardStats {
    total_applications: number;
    total_users: number;
    total_roles: number;
    pending_requests: number;
    applications_this_month: number;
    users_this_month: number;
    recent_activity: {
        date: string;
        event: string;
        user: string;
        status: string;
    }[];
    pending_approvals: {
        name: string;
        description: string;
        id: number;
    }[];
    total_records: number;
    current_page: number;
    per_page: number;
}

interface DashboardProps extends PageProps {
    stats?: DashboardStats;
}

export default function Dashboard({ auth, stats }: DashboardProps) {
    console.log('Stats from backend:', stats);
    
    const statsData = stats || {
        total_applications: 4,
        total_users: 5,
        total_roles: 5,
        pending_requests: 1,
        applications_this_month: 4,
        users_this_month: 5,
        recent_activity: [
            {
                date: "Aug 26, 06:57",
                event: "HRIS: Request New Access",
                user: "System Admin",
                status: "approved"
            },
            {
                date: "Aug 26, 06:57",
                event: "MRF: Change Role",
                user: "Joseph Riz",
                status: "approved"
            },
            {
                date: "Aug 26, 06:57",
                event: "DMS: Revoke Access",
                user: "Andy Bonifacio",
                status: "rejected"
            },
            {
                date: "Aug 26, 06:57",
                event: "RFP: Request Access",
                user: "Anthony Luna",
                status: "pending"
            }
        ],
        pending_approvals: [
            {
                name: "Anthony Luna",
                description: "RFP: Request Access",
                id: 4
            }
        ],
        total_records: 4,
        current_page: 1,
        per_page: 5,
    };

    const getStatusClass = (status: string) => {
        if (status === "approved") return "equisuite-status-approved";
        if (status === "rejected") return "equisuite-status-rejected";
        return "equisuite-status-pending";
    };

    const getStatusLabel = (status: string) => {
        return status.charAt(0).toUpperCase() + status.slice(1);
    };

    return (
        <AuthenticatedLayout auth={auth}>
            <div className="equisuite-stats-grid equisuite-stats-grid-4">
                <div className="equisuite-stat-card">
                    <div className="equisuite-stat-label">Total Applications</div>
                    <div className="equisuite-stat-value">
                        {statsData.total_applications}
                    </div>
                    <div className="equisuite-stat-badge">
                        +{statsData.applications_this_month} this month
                    </div>
                </div>
                <div className="equisuite-stat-card">
                    <div className="equisuite-stat-label">Total Users</div>
                    <div className="equisuite-stat-value">
                        {statsData.total_users}
                    </div>
                    <div className="equisuite-stat-badge">
                        +{statsData.users_this_month} this month
                    </div>
                </div>
                <div className="equisuite-stat-card">
                    <div className="equisuite-stat-label">Total Roles</div>
                    <div className="equisuite-stat-value">
                        {statsData.total_roles}
                    </div>
                    <div className="equisuite-stat-badge">
                        +{statsData.total_roles} user roles
                    </div>
                </div>
                <div className="equisuite-stat-card equisuite-stat-card-pending">
                    <div className="equisuite-stat-label">Pending Requests</div>
                    <div className="equisuite-stat-value">
                        {statsData.pending_requests}
                    </div>
                    <div className="equisuite-stat-badge equisuite-stat-badge-warning">
                        Needs Review
                    </div>
                </div>
            </div>

            <div className="equisuite-dashboard-grid">
                <div className="equisuite-activity-section">
                    <div className="equisuite-section-header">
                        <div>
                            <div className="equisuite-section-title">Recent Activity</div>
                            <div className="equisuite-section-subtitle">Latest control panel events</div>
                        </div>
                    </div>

                    {statsData.recent_activity.length > 0 ? (
                        <>
                            <div className="equisuite-table-wrap">
                                <table className="equisuite-table">
                                    <thead>
                                        <tr>
                                            <th>DATE & TIME</th>
                                            <th>EVENT</th>
                                            <th>USER</th>
                                            <th>STATUS</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {statsData.recent_activity.map((item, index) => (
                                            <tr key={index}>
                                                <td>{item.date}</td>
                                                <td>{item.event}</td>
                                                <td>{item.user}</td>
                                                <td>
                                                    <span className={`equisuite-status-badge ${getStatusClass(item.status)}`}>
                                                        {getStatusLabel(item.status)}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="equisuite-pagination">
                                <div className="equisuite-pagination-info">
                                    Showing {statsData.recent_activity.length} of {statsData.total_records} records
                                </div>
                                <div className="equisuite-pagination-controls">
                                    <button className="equisuite-pagination-btn">
                                        <ChevronLeft size={14} />
                                    </button>
                                    <button className="equisuite-pagination-btn equisuite-pagination-btn-active">1</button>
                                    <button className="equisuite-pagination-btn">2</button>
                                    <button className="equisuite-pagination-btn">
                                        <ChevronRight size={14} />
                                    </button>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="equisuite-empty">No recent activity</div>
                    )}
                </div>

                <div className="equisuite-sidebar-card">
                    <div className="equisuite-sidebar-section">
                        <div className="equisuite-section-title mb-4">Quick Actions</div>
                        <div className="equisuite-actions-buttons">
                            <button className="equisuite-btn-primary">
                                <Plus size={16} /> Create Application
                            </button>
                            <button className="equisuite-btn-success">
                                <UserPlus size={16} /> Add User
                            </button>
                            <button className="equisuite-btn-outline">
                                <Eye size={16} /> View Requests
                            </button>
                        </div>
                    </div>

                    <div className="equisuite-sidebar-section">
                        <div className="equisuite-section-title mb-4">Pending Approvals</div>
                        {statsData.pending_approvals.length > 0 ? (
                            <div className="space-y-4">
                                {statsData.pending_approvals.map((item) => (
                                    <div key={item.id} className="equisuite-pending-item">
                                        <div className="equisuite-pending-name">{item.name}</div>
                                        <div className="equisuite-pending-desc">{item.description}</div>
                                        <div className="equisuite-pending-actions">
                                            <button className="equisuite-btn-approve">
                                                <Check size={12} /> Approve
                                            </button>
                                            <button className="equisuite-btn-reject">
                                                <X size={12} /> Reject
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="equisuite-empty">No pending approvals</div>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}