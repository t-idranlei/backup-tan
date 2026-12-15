import React, { createContext, useState, useContext, useEffect, type ReactNode } from 'react';
import {
    login as apiLogin,
    getMe,
    changePassword as apiChangePassword,
    type Admin,
} from '../api/auth';

interface AuthContextType {
    admin: Admin | null;
    token: string | null;
    loading: boolean;
    login: (username: string, password: string) => Promise<any>;
    logout: () => void;
    changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
    refreshMe: () => Promise<void>;
    isAuthenticated: boolean;
    mustChangePassword: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

interface AuthProviderProps {
    children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
    const [admin, setAdmin] = useState<Admin | null>(null);
    const [loading, setLoading] = useState(true);
    const [token, setToken] = useState<string | null>(localStorage.getItem('token'));

    useEffect(() => {
        const loadAdmin = async () => {
            if (token) {
                try {
                    const response = await getMe();
                    setAdmin(response.data);
                } catch {
                    localStorage.removeItem('token');
                    localStorage.removeItem('admin');
                    setToken(null);
                    setAdmin(null);
                }
            }
            setLoading(false);
        };
        loadAdmin();
    }, [token]);

    const login = async (username: string, password: string) => {
        const response = await apiLogin(username, password);
        const { admin: adminData, token: newToken } = response.data;
        localStorage.setItem('token', newToken);
        localStorage.setItem('admin', JSON.stringify(adminData));
        setToken(newToken);
        setAdmin(adminData);
        return response;
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('admin');
        setToken(null);
        setAdmin(null);
    };

    const changePassword = async (currentPassword: string, newPassword: string) => {
        const response = await apiChangePassword(currentPassword, newPassword);
        setAdmin(response.data);
        localStorage.setItem('admin', JSON.stringify(response.data));
    };

    const refreshMe = async () => {
        const response = await getMe();
        setAdmin(response.data);
    };

    const value: AuthContextType = {
        admin,
        token,
        loading,
        login,
        logout,
        changePassword,
        refreshMe,
        isAuthenticated: !!admin,
        mustChangePassword: !!admin?.must_change_password,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};