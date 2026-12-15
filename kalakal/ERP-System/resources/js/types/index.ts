export interface User {
    id: number;
    name: string;
    email: string;
    status?: string;
    created_at?: string;
    updated_at?: string;
}

export interface Role {
    id: number;
    name: string;
    slug: string;
    description?: string | null;
    is_active?: boolean;
    users_count?: number;
}

export interface Application {
    id: number;
    name: string;
    slug: string;
    icon: string | null;
    description: string | null;
    path?: string | null;
    approval_dept?: string | null;
    is_active: boolean;
    created_by?: number;
    created_at?: string;
    updated_at?: string;
    deleted_at?: string | null;
    access?: AppAccess[];
    requests?: AppRequest[];
}

export interface AppAccess {
    id: number;
    user_id: number;
    application_id: number;
    access_type: string;
    user?: User;
}

export interface AppRequest {
    id: number;
    user_id: number;
    application_id: number;
    status: string;
    request_type: string;
    remarks?: string | null;
    created_at?: string;
    application?: Application;
    user?: User;
    approvals?: Approval[];
}

export interface Approval {
    id: number;
    request_id: number;
    application_id: number;
    approver_id?: number | null;
    level: number;
    status: string;
    remarks?: string | null;
    acted_at?: string | null;
    approver?: User;
}

export interface Paginated<T> {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

export interface PageProps {
    auth: {
        user: User | null;
    };
    flash?: {
        success?: string;
        error?: string;
    };
    [key: string]: unknown;
}
