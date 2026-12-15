export interface User {
    id: number;
    name: string;
    email: string;
    created_at: string;
    updated_at: string;
}

export interface DashboardStats {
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

export interface PageProps<T = any> {
    auth: {
        user: User | null;
    };
    stats?: DashboardStats;
    [key: string]: any;
}

export interface Application {
    id: number;
    name: string;
    slug: string;
    icon: string | null;
    description: string | null;
    is_active: boolean;
    created_by: number;
    created_at: string;
    updated_at: string;
    deleted_at: string | null;
    access?: any[];
    requests?: any[];
}