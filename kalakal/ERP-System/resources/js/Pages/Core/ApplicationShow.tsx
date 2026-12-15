import React, { useState } from "react";
import { PageProps } from "../../types";
import { router } from "@inertiajs/react";
import AuthenticatedLayout from "../../Layouts/AuthenticatedLayout";
import {
    Activity,
    AppWindow,
    ArrowLeft,
    BarChart3,
    Briefcase,
    Check,
    ClipboardList,
    Coins,
    Edit,
    FileText,
    FolderOpen,
    KeyRound,
    LayoutDashboard,
    Settings,
    Shield,
    Trash2,
    UserPlus,
    Users,
    Wallet,
    X,
} from "lucide-react";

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

interface ApplicationShowProps extends PageProps {
    application: {
        id: number;
        name: string;
        slug: string;
        icon: string | null;
        description: string | null;
        is_active: boolean;
        created_at: string;
        updated_at: string;
        access: any[];
        requests: any[];
    };
}

export default function ApplicationShow({
    auth,
    application,
}: ApplicationShowProps) {
    const [showAddAccess, setShowAddAccess] = useState(false);
    const [selectedUser, setSelectedUser] = useState("");
    const [selectedUserEmail, setSelectedUserEmail] = useState("");
    const [emailError, setEmailError] = useState("");
    const [selectedTier, setSelectedTier] = useState("L1");
    const [selectedAccessType, setSelectedAccessType] = useState("Viewer");

    const tiers = [
        { value: "L1", label: "L1 Employee" },
        { value: "L2", label: "L2 Employee" },
        { value: "L3", label: "L3 Employee" },
        { value: "L4", label: "L4 Employee" },
    ];

    const accessTypes = [
        {
            value: "Viewer",
            color: "bg-blue-50 text-blue-700 ring-blue-600/20 ",
        },
        {
            value: "Requestor",
            color: "bg-amber-50 text-amber-700 ring-amber-600/20 ",
        },
        {
            value: "Approver",
            color: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
        },
        {
            value: "App Manager",
            color: "bg-purple-50 text-purple-700 ring-purple-600/20 ",
        },
        {
            value: "System Admin",
            color: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 ",
        },
    ];

    const getAccessBadge = (type: string) => {
        const found = accessTypes.find((a) => a.value === type);
        return found || accessTypes[0];
    };

    const validateEmail = (email: string) => {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return emailRegex.test(email);
    };

    const handleAddAccess = () => {
        if (!selectedUserEmail) {
            alert("Please Enter Email!");
            return;
        }
        if (!validateEmail(selectedUserEmail)) {
            alert("Please Enter a valid email address");
            return;
        }

        const payload: any = {
            user_id: selectedUser,
            email: selectedUserEmail,
            access_type: selectedAccessType,
        };

        if (
            selectedAccessType !== "App Manager" &&
            selectedAccessType !== "System Admin"
        ) {
            if (!selectedTier) {
                alert("Please select a tier!");
                return;
            }
            payload.tier = selectedTier;
        }

        router.post(
            `/core/applications/${application.id}/access`,
            payload,
            {
                onSuccess: () => {
                    setShowAddAccess(false);
                    setSelectedUser("");
                    setSelectedUserEmail("");
                    setEmailError("");
                },
                onError: () => alert("Failed to add access."),
            },
        );
    };

    const handleRemoveAccess = (userId: number) => {
        if (confirm("Remove access for this user?")) {
            router.delete(
                `/core/applications/${application.id}/access/${userId}`,
                {
                    onError: () => alert("Failed to remove access."),
                },
            );
        }
    };

    const handleDelete = () => {
        if (confirm(`Delete "${application.name}"?`)) {
            router.delete(`/core/applications/${application.id}`);
        }
    };
    return (
        <AuthenticatedLayout auth={auth}>
            <div className="max-w-5xl mx-auto space-y-6">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => router.get("/core/applications")}
                            className="text-gray-500 hover:text-gray-700"
                        >
                            <ArrowLeft size={24} />
                        </button>
                        <h1 className="text-2xl font-bold">
                            Application Details
                        </h1>
                    </div>
                    <div className="flex gap-2">
                        <button
                            onClick={() =>
                                router.get(
                                    `/core/applications/${application.id}/edit`,
                                )
                            }
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-yellow-700 bg-yellow-50 border border-yellow-200 rounded-lg hover:bg-yellow-100 hover:border-yellow-300 transition-all duration-200"
                        >
                            <Edit size={16} />
                            Edit
                        </button>
                        <button
                            onClick={handleDelete}
                            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 hover:border-red-300 transition-all duration-200"
                        >
                            <Trash2 size={16} />
                            Delete
                        </button>
                    </div>
                </div>
                <div className="space-y-4">
                    <div className="flex items-center gap-4">
                        <div className="text-blue-600">
                            {iconMap[application.icon || "AppWindow"] || (
                                <AppWindow
                                    size={48}
                                    className="text-blue-600"
                                />
                            )}
                        </div>
                        <div>
                            <h2 className="text-3xl font-bold">
                                {application.name}
                            </h2>
                            <p className="text-gray-500">
                                ID: {application.slug}
                            </p>
                        </div>
                    </div>
                    <div className="border-t pt-4">
                        <h3 className="font-semibold text-gray-700">
                            Description
                        </h3>
                        <p className="text-gray-600">
                            {application.description || "No Description"}
                        </p>
                    </div>
                    <div className="border-t pt-4">
                        <h3 className="font-semibold text-gray-700">Status</h3>
                        <span
                            className={`inline-block px-3 py-1 rounded text-sm ${application.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                        >
                            {application.is_active ? "Active" : "Inactive"}
                        </span>
                    </div>
                    <div className="border-t pt-4 grid grid-cols-2 gap-4">
                        <div>
                            <h3 className="font-semibold text-gray-700">
                                Created
                            </h3>
                            <p className="text-gray-700">
                                {new Date(
                                    application.created_at,
                                ).toLocaleDateString()}
                            </p>
                        </div>
                        <div>
                            <h3 className="font-semibold text-gray-700">
                                Last Updated
                            </h3>
                            <p className="text-gray-700">
                                {new Date(
                                    application.updated_at,
                                ).toLocaleDateString()}
                            </p>
                        </div>
                    </div>
                    <div className="border-t pt-4">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold text-gray-700">
                                Access Control
                            </h3>
                            <span className="text-xs font-medium text-gray-400 bg-gray-100 px-2.5 py-0.5 rounded-full">
                                {application.access?.length || 0} users
                            </span>
                        </div>

                        <button
                            onClick={() => setShowAddAccess(!showAddAccess)}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 mb-3 text-sm font-medium text-blue-700 bg-blue-50 rounded-lg border-2 border-dashed border-blue-200 hover:bg-blue-100 hover:border-blue-300 transition-all duration-200"
                        >
                            <UserPlus size={16} />
                            Add User Access
                        </button>

                        {showAddAccess && (
                            <div className="mb-4 p-4 bg-gray-50 rounded-xl border border-gray-200/70">
                                <p className="text-sm text-gray-500 mb-3">
                                    Add a new user to this application.
                                </p>
                                <div className="flex flex-col sm:flex-row gap-3">
                                    <div className="flex-1">
                                        <label className="block text-xs font-medium text-gray-500 mb-1">
                                            Employee Name
                                        </label>
                                        <input
                                            type="text"
                                            placeholder="e.g., John Doe"
                                            value={selectedUser}
                                            onChange={(e) =>
                                                setSelectedUser(e.target.value)
                                            }
                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                                        />
                                    </div>
                                    <div className="flex-1">
                                        <label className="block text-xs font-medium text-gray-500 mb-1">
                                            Email Address
                                        </label>
                                        <input
                                            type="email"
                                            placeholder="e.g., j.doe@company.com"
                                            value={selectedUserEmail}
                                            onChange={(e) => {
                                                const email = e.target.value;
                                                setSelectedUserEmail(email);
                                                if (
                                                    email &&
                                                    !validateEmail(email)
                                                ) {
                                                    setEmailError(
                                                        "Invalid email format",
                                                    );
                                                } else {
                                                    setEmailError("");
                                                }
                                            }}
                                            className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition ${
                                                emailError
                                                    ? "border-red-500"
                                                    : "border-gray-200"
                                            }`}
                                        />
                                        {emailError && (
                                            <p className="text-red-500 text-xs mt-1">
                                                {emailError}
                                            </p>
                                        )}
                                    </div>
                                    {selectedAccessType !== "App Manager" &&
                                        selectedAccessType !==
                                            "System Admin" && (
                                            <div className="sm:w-40">
                                                <label className="block text-xs font-medium text-gray-500 mb-1">
                                                    Tier
                                                </label>
                                                <select
                                                    value={selectedTier}
                                                    onChange={(e) =>
                                                        setSelectedTier(
                                                            e.target.value,
                                                        )
                                                    }
                                                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                                                >
                                                    {tiers.map((tier) => (
                                                        <option
                                                            key={tier.value}
                                                            value={tier.value}
                                                        >
                                                            {tier.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        )}
                                    <div className="sm:w-40">
                                        <label className="block text-xs font-medium text-gray-500 mb-1">
                                            Access Type
                                        </label>
                                        <select
                                            value={selectedAccessType}
                                            onChange={(e) =>
                                                setSelectedAccessType(
                                                    e.target.value,
                                                )
                                            }
                                            className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                                        >
                                            {accessTypes.map((type) => (
                                                <option
                                                    key={type.value}
                                                    value={type.value}
                                                >
                                                    {type.value}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="flex items-end gap-2">
                                        <button
                                            onClick={handleAddAccess}
                                            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition flex items-center gap-1.5"
                                        >
                                            <Check size={16} />
                                            Add
                                        </button>
                                        <button
                                            onClick={() => {
                                                setShowAddAccess(false);
                                                setSelectedUser("");
                                                setSelectedUserEmail("");
                                                setEmailError("");
                                            }}
                                            className="px-3 py-2 text-gray-400 hover:text-gray-600 transition"
                                        >
                                            <X size={18} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {application.access && application.access.length > 0 ? (
                            <div className="space-y-2">
                                {application.access.map((a: any) => {
                                    const badge = getAccessBadge(a.access_type);
                                    return (
                                        <div
                                            key={a.id}
                                            className="flex items-center justify-between gap-3 bg-white rounded-xl px-4 py-3 border border-gray-100/80 hover:border-gray-200 transition-all duration-200"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-9 h-9 rounded-full bg-linear-to-br from-blue-100 to-blue-200 flex items-center justify-center text-blue-700 text-sm font-semibold shrink-0">
                                                    {a.user?.name
                                                        ?.charAt(0)
                                                        ?.toUpperCase() || "U"}
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-sm font-medium text-gray-800 truncate">
                                                        {a.user?.name ||
                                                            `User #${a.user_id}`}
                                                    </p>

                                                    <p className="text-xs text-gray-400 truncate">
                                                        {a.user?.email ||
                                                            `user${a.user_id}@company.com`}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3 shrink-0">
                                                <span
                                                    className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ring-1 ${badge.color}`}
                                                >
                                                    {a.access_type}
                                                </span>
                                                <button
                                                    onClick={() =>
                                                        handleRemoveAccess(
                                                            a.user_id,
                                                        )
                                                    }
                                                    className="p-1 text-gray-400 hover:text-red-500 transition-colors"
                                                >
                                                    <X size={16} />
                                                </button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="text-center py-6 bg-gray-50/50 rounded-xl">
                                <Shield
                                    size={32}
                                    className="mx-auto text-gray-300 mb-2"
                                />
                                <p className="text-gray-400 text-sm">
                                    No access assigned
                                </p>
                                <p className="text-xs text-gray-300">
                                    Add a user to grant access
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="border-t pt-4">
                        <h3 className="font-semibold text-gray-700 mb-2">
                            Requests
                        </h3>
                        {application.requests &&
                        application.requests.length > 0 ? (
                            <div className="space-y-1">
                                {application.requests.map((r: any) => (
                                    <div
                                        key={r.id}
                                        className="text-sm text-gray-600"
                                    >
                                        User #{r.user_id} — {r.status} (
                                        {r.request_type})
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-gray-400 text-sm">No Requests</p>
                        )}
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
