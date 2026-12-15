import React, { ReactNode, useState, useEffect, useRef } from "react";
import { Link, usePage, useForm } from "@inertiajs/react";
import {
    LayoutDashboard,
    AppWindow,
    Users,
    FileText,
    Bell,
    Menu,
    Settings,
    Sun,
    Moon,
    Monitor,
    LogOut,
    Key,
    User,
    ChevronDown
} from "lucide-react";

interface AuthenticatedLayoutProps {
    auth: any;
    children: ReactNode;
}

export default function AuthenticatedLayout({
    auth,
    children,
}: AuthenticatedLayoutProps) {
    const { url } = usePage();
    const [collapsed, setCollapsed] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [themeMenuOpen, setThemeMenuOpen] = useState(false);
    const [theme, setTheme] = useState<"light" | "dark" | "system">("system");
    const userMenuRef = useRef<HTMLDivElement>(null);
    const themeMenuRef = useRef<HTMLDivElement>(null);
    const { post } = useForm();

    useEffect(() => {
        const savedTheme =
            (localStorage.getItem("equisuite-theme") as
                | "light"
                | "dark"
                | "system") || "system";
        setTheme(savedTheme);
        applyTheme(savedTheme);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
                setUserMenuOpen(false);
            }
            if (themeMenuRef.current && !themeMenuRef.current.contains(event.target as Node)) {
                setThemeMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const applyTheme = (selectedTheme: "light" | "dark" | "system") => {
        const root = document.documentElement;
        const isDark =
            selectedTheme === "dark" ||
            (selectedTheme === "system" &&
                window.matchMedia("(prefers-color-scheme: dark)").matches);

        if (isDark) {
            root.classList.add("dark");
        } else {
            root.classList.remove("dark");
        }
    };

    const toggleTheme = (selectedTheme: "light" | "dark" | "system") => {
        setTheme(selectedTheme);
        localStorage.setItem("equisuite-theme", selectedTheme);
        applyTheme(selectedTheme);
        setThemeMenuOpen(false);
    };

    const toggleSidebar = () => {
        setCollapsed(!collapsed);
    };

    const handleLogout = () => {
        post('/logout');
    };

    const navigation = [
        { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
        { name: "Applications", href: "/applications", icon: AppWindow },
        { name: "Users", href: "/users", icon: Users },
        { name: "Roles", href: "/roles", icon: Key },
        { name: "Requests", href: "/requests", icon: FileText },
    ];

    const isActive = (href: string) => {
        if (href === "/dashboard") return url === "/dashboard";
        return url.startsWith(href);
    };

    const getThemeIcon = () => {
        if (theme === "light") return <Sun size={18} />;
        if (theme === "dark") return <Moon size={18} />;
        return <Monitor size={18} />;
    };

    const getThemeLabel = () => {
        if (theme === "light") return "Light";
        if (theme === "dark") return "Dark";
        return "System";
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
            <aside
                className={`equisuite-sidebar ${collapsed ? "equisuite-sidebar-collapsed" : ""}`}
            >
                <div className="equisuite-sidebar-brand">
                    <Link href="/dashboard" className="flex items-center gap-3">
                        <img
                            src="/equiserve_white_logo.png"
                            alt="EquiSuite"
                            className={`h-10 w-auto ${collapsed ? "mx-auto" : ""}`}
                        />
                    </Link>
                </div>

                <nav className="equisuite-sidebar-nav">
                    {navigation.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.href);
                        return (
                            <Link
                                key={item.name}
                                href={item.href}
                                className={`equisuite-sidebar-nav-item ${
                                    active
                                        ? "equisuite-sidebar-nav-item-active"
                                        : "equisuite-sidebar-nav-item-inactive"
                                } ${collapsed ? "equisuite-sidebar-nav-item-collapsed" : ""}`}
                                title={collapsed ? item.name : ""}
                            >
                                <Icon className="equisuite-sidebar-nav-icon" />
                                {!collapsed && (
                                    <span className="flex-1">{item.name}</span>
                                )}
                            </Link>
                        );
                    })}
                </nav>

                <div
                    className={`equisuite-sidebar-footer ${collapsed ? "equisuite-sidebar-footer-collapsed" : ""}`}
                >
                    {!collapsed ? (
                        <>
                            <div
                                className="equisuite-sidebar-user"
                                onClick={() => setUserMenuOpen(!userMenuOpen)}
                            >
                                <div className="equisuite-sidebar-avatar">
                                    {auth?.user?.name?.charAt(0) || "U"}
                                </div>
                                <div className="equisuite-sidebar-user-info">
                                    <div className="equisuite-sidebar-user-name">
                                        {auth?.user?.name || "Employee Name"}
                                    </div>
                                    <div className="equisuite-sidebar-user-role">
                                        {auth?.user?.role || "System Admin"}
                                    </div>
                                </div>
                                <ChevronDown size={16} className={`equisuite-user-chevron ${userMenuOpen ? "equisuite-chevron-open" : ""}`} />
                            </div>

                            {userMenuOpen && (
                                <div className="equisuite-user-dropdown" ref={userMenuRef}>
                                    <div className="equisuite-dropdown-item">
                                        <div className="equisuite-dropdown-icon">
                                            <User size={16} />
                                        </div>
                                        <span>Profile</span>
                                    </div>
                                    <div className="equisuite-dropdown-item">
                                        <div className="equisuite-dropdown-icon">
                                            <Settings size={16} />
                                        </div>
                                        <span>Settings</span>
                                    </div>
                                    <div className="equisuite-dropdown-divider"></div>
                                    <div 
                                        className="equisuite-dropdown-item equisuite-dropdown-danger"
                                        onClick={handleLogout}
                                    >
                                        <div className="equisuite-dropdown-icon">
                                            <LogOut size={16} />
                                        </div>
                                        <span>Logout</span>
                                    </div>
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="equisuite-sidebar-footer-collapsed-content">
                            <div
                                className="equisuite-sidebar-avatar equisuite-avatar-clickable"
                                onClick={() => setUserMenuOpen(!userMenuOpen)}
                            >
                                {auth?.user?.name?.charAt(0) || "U"}
                            </div>

                            {userMenuOpen && (
                                <div className="equisuite-user-dropdown equisuite-user-dropdown-collapsed" ref={userMenuRef}>
                                    <div className="equisuite-dropdown-item">
                                        <div className="equisuite-dropdown-icon">
                                            <User size={16} />
                                        </div>
                                        <span>Profile</span>
                                    </div>
                                    <div className="equisuite-dropdown-item">
                                        <div className="equisuite-dropdown-icon">
                                            <Settings size={16} />
                                        </div>
                                        <span>Settings</span>
                                    </div>
                                    <div className="equisuite-dropdown-divider"></div>
                                    <div 
                                        className="equisuite-dropdown-item equisuite-dropdown-danger"
                                        onClick={handleLogout}
                                    >
                                        <div className="equisuite-dropdown-icon">
                                            <LogOut size={16} />
                                        </div>
                                        <span>Logout</span>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </aside>

            <main
                className={`equisuite-main ${collapsed ? "equisuite-main-expanded" : ""}`}
            >
                <header className="equisuite-header">
                    <div className="equisuite-header-content">
                        <div className="equisuite-header-left">
                            <button
                                onClick={toggleSidebar}
                                className="equisuite-header-toggle"
                            >
                                <Menu size={20} />
                            </button>
                            <div className="equisuite-header-title">
                                ERP System /{" "}
                                <span className="equisuite-header-title-highlight">
                                    Control Panel
                                </span>
                            </div>
                        </div>
                        <div className="equisuite-header-right">
                            <div className="equisuite-header-theme">
                                <button
                                    onClick={() => setThemeMenuOpen(!themeMenuOpen)}
                                    className="equisuite-header-theme-btn"
                                    title={`Theme: ${getThemeLabel()}`}
                                >
                                    {getThemeIcon()}
                                </button>
                                {themeMenuOpen && (
                                    <div className="equisuite-header-theme-dropdown" ref={themeMenuRef}>
                                        <button
                                            onClick={() => toggleTheme("light")}
                                            className={`equisuite-theme-option ${theme === "light" ? "active" : ""}`}
                                        >
                                            <Sun size={16} />
                                            Light
                                            {theme === "light" && <span className="equisuite-settings-check">✓</span>}
                                        </button>
                                        <button
                                            onClick={() => toggleTheme("dark")}
                                            className={`equisuite-theme-option ${theme === "dark" ? "active" : ""}`}
                                        >
                                            <Moon size={16} />
                                            Dark
                                            {theme === "dark" && <span className="equisuite-settings-check">✓</span>}
                                        </button>
                                        <button
                                            onClick={() => toggleTheme("system")}
                                            className={`equisuite-theme-option ${theme === "system" ? "active" : ""}`}
                                        >
                                            <Monitor size={16} />
                                            System
                                            {theme === "system" && <span className="equisuite-settings-check">✓</span>}
                                        </button>
                                    </div>
                                )}
                            </div>
                            <button className="equisuite-notification-btn">
                                <Bell size={20} />
                                <span className="equisuite-notification-dot"></span>
                            </button>
                            <div className="equisuite-header-datetime">
                                {new Date().toLocaleDateString("en-US", {
                                    weekday: "long",
                                    year: "numeric",
                                    month: "long",
                                    day: "numeric",
                                })}
                            </div>
                        </div>
                    </div>
                </header>

                <div className="equisuite-content">{children}</div>
            </main>
        </div>
    );
}