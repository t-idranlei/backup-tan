import { Link, usePage, router } from "@inertiajs/react";
import {
    AppWindow,
    ChevronLeft,
    ChevronRight,
    KeyRound,
    LayoutDashboard,
    Menu,
    Users,
    User,
    LogOut,
    Settings,
    ChevronDown,
} from "lucide-react";
import React, { useState, useRef, useEffect } from "react";
import { PageProps } from "../types";

interface NavigationItem {
    name: string;
    href: string;
    icon: React.ReactNode;
}

const navigation: NavigationItem[] = [
    {
        name: "Dashboard",
        href: "/dashboard",
        icon: <LayoutDashboard size={20} />,
    },
    {
        name: "Applications",
        href: "/core/applications",
        icon: <AppWindow size={20} />,
    },
    { name: "Users", href: "/core/users", icon: <Users size={20} /> },
    { name: "Roles", href: "/core/roles", icon: <KeyRound size={20} /> },
];

export default function AuthenticatedLayout({
    children,
    auth,
}: {
    children: React.ReactNode;
    auth: PageProps["auth"];
}) {
    const { url } = usePage();
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [isProfileOpen, setIsProfileOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsProfileOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const toggleSidebar = () => {
        setIsCollapsed(!isCollapsed);
    };

    const handleLogout = () => {
        router.post('/logout');
    };

    return (
        <div className="min-h-screen bg-gray-100">
            <div
                className={`fixed left-0 top-0 h-full bg-blue-950 text-white transition-all duration-300 z-50 flex flex-col ${
                    isCollapsed ? "w-16" : "w-64"
                }`}
            >
                <div
                    className={`flex items-center p-4 border-b border-blue-600 ${
                        isCollapsed ? "justify-center" : "justify-between"
                    }`}
                >
                    <Link href="/dashboard">
                        <img 
                            src="/equiserve_white_logo.png" 
                            alt="EquiSuite" 
                            className={`${isCollapsed ? "h-8" : "h-10"} w-auto`}
                        />
                    </Link>
                    <button
                        onClick={toggleSidebar}
                        className="p-1 rounded-lg hover:bg-blue-800 transition"
                    >
                        {isCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
                    </button>
                </div>

                <nav className="flex-1 mt-4">
                    {navigation.map((item) => (
                        <Link
                            key={item.name}
                            href={item.href}
                            className={`flex items-center gap-3 px-4 py-3 hover:bg-blue-800 transition ${
                                url.startsWith(item.href) ? "bg-blue-800" : ""
                            } ${isCollapsed ? "justify-center" : ""}`}
                            title={isCollapsed ? item.name : ""}
                        >
                            {item.icon}
                            {!isCollapsed && item.name}
                        </Link>
                    ))}
                </nav>

                <div className="border-t border-blue-800 p-4" ref={dropdownRef}>
                    <button
                        onClick={() => setIsProfileOpen(!isProfileOpen)}
                        className={`flex items-center gap-3 w-full hover:bg-blue-800 rounded-lg px-3 py-2 transition ${
                            isCollapsed ? "justify-center" : ""
                        }`}
                    >
                        <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-semibold shrink-0">
                            {auth?.user?.name?.charAt(0)?.toUpperCase() || 'U'}
                        </div>
                        {!isCollapsed && (
                            <>
                                <div className="flex-1 text-left">
                                    <p className="text-sm font-medium truncate">
                                        {auth?.user?.name || 'Guest'}
                                    </p>
                                    <p className="text-xs text-blue-300 truncate">
                                        {auth?.user?.email || 'guest@example.com'}
                                    </p>
                                </div>
                                <ChevronDown 
                                    size={16} 
                                    className={`text-blue-300 transition-transform ${isProfileOpen ? 'rotate-180' : ''}`} 
                                />
                            </>
                        )}
                    </button>

                    {isProfileOpen && !isCollapsed && (
                        <div className="mt-2 bg-white rounded-lg shadow-lg border border-gray-200 py-1 text-gray-700">
                            <button
                                onClick={() => router.get('/profile')}
                                className="w-full flex items-center gap-3 px-4 py-2 text-sm hover:bg-gray-50 transition"
                            >
                                <Settings size={16} />
                                Settings
                            </button>
                            <button
                                onClick={handleLogout}
                                className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition"
                            >
                                <LogOut size={16} />
                                Logout
                            </button>
                        </div>
                    )}
                </div>
            </div>

            <div
                className={`transition-all duration-300 ${
                    isCollapsed ? "ml-16" : "ml-64"
                }`}
            >
                <header className="bg-white shadow-sm px-6 py-4 flex justify-between items-center">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={toggleSidebar}
                            className="p-2 rounded-lg hover:bg-gray-100 transition lg:hidden"
                        >
                            <Menu size={24} />
                        </button>
                        <h1 className="text-xl font-semibold">Control Panel</h1>
                    </div>
                    {/* <span className="text-sm text-gray-600">
                        {auth?.user?.name || 'Admin'}
                    </span> */}
                </header>
                <main className="p-6">{children}</main>
            </div>

            {isCollapsed && (
                <div
                    className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
                    onClick={() => setIsCollapsed(false)}
                />
            )}
        </div>
    );
}