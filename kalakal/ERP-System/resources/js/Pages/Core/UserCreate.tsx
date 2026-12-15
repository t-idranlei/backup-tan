import React, { useState } from "react";
import { router } from "@inertiajs/react";
import AuthenticatedLayout from "../../Layouts/AuthenticatedLayout";
import { Application, PageProps, Role } from "../../types";
import { ArrowLeft, Check, X } from "lucide-react";

interface UserCreateProps extends PageProps {
    roles: Role[];
    applications: Application[];
}

export default function UserCreate({
    auth,
    roles,
    applications,
}: UserCreateProps) {
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        password: "",
        status: "Active",
        roles: [] as number[],
        applications: [] as { application_id: number; access_type: string }[],
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        router.post("/core/users", formData, {
            onError: (err) => {
                setErrors(err as Record<string, string>);
                setProcessing(false);
            },
            onFinish: () => setProcessing(false),
        });
    };

    const toggleRole = (roleId: number) => {
        setFormData((prev) => ({
            ...prev,
            roles: prev.roles.includes(roleId)
                ? prev.roles.filter((id) => id !== roleId)
                : [...prev.roles, roleId],
        }));
    };

    const toggleApplication = (appId: number) => {
        setFormData((prev) => {
            const exists = prev.applications.find(
                (a) => a.application_id === appId,
            );
            if (exists) {
                return {
                    ...prev,
                    applications: prev.applications.filter(
                        (a) => a.application_id !== appId,
                    ),
                };
            }
            return {
                ...prev,
                applications: [
                    ...prev.applications,
                    { application_id: appId, access_type: "Viewer" },
                ],
            };
        });
    };

    const setAccessType = (appId: number, accessType: string) => {
        setFormData((prev) => ({
            ...prev,
            applications: prev.applications.map((a) =>
                a.application_id === appId
                    ? { ...a, access_type: accessType }
                    : a,
            ),
        }));
    };

    const accessTypes = [
        "Viewer",
        "Requestor",
        "Approver",
        "App Manager",
        "System Admin",
    ];

    return (
        <AuthenticatedLayout auth={auth}>
            <div className="max-w-2xl mx-auto bg-white rounded-lg shadow p-6">
                <div className="flex items-center gap-4 mb-6">
                    <button
                        onClick={() => router.get("/core/users")}
                        className="text-gray-500 hover:text-gray-700"
                    >
                        <ArrowLeft size={24} />
                    </button>
                    <h1 className="text-2xl font-bold">Create User</h1>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Name
                        </label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) =>
                                setFormData({ ...formData, name: e.target.value })
                            }
                            className="w-full border rounded px-3 py-2 mt-1"
                            required
                        />
                        {errors.name && (
                            <p className="text-red-500 text-sm">{errors.name}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Email
                        </label>
                        <input
                            type="email"
                            value={formData.email}
                            onChange={(e) =>
                                setFormData({ ...formData, email: e.target.value })
                            }
                            className="w-full border rounded px-3 py-2 mt-1"
                            required
                        />
                        {errors.email && (
                            <p className="text-red-500 text-sm">{errors.email}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Password
                        </label>
                        <input
                            type="password"
                            value={formData.password}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    password: e.target.value,
                                })
                            }
                            className="w-full border rounded px-3 py-2 mt-1"
                            required
                        />
                        {errors.password && (
                            <p className="text-red-500 text-sm">
                                {errors.password}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Status
                        </label>
                        <select
                            value={formData.status}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    status: e.target.value,
                                })
                            }
                            className="w-full border rounded px-3 py-2 mt-1"
                        >
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Roles
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {roles.map((role) => (
                                <button
                                    key={role.id}
                                    type="button"
                                    onClick={() => toggleRole(role.id)}
                                    className={`px-3 py-1 rounded-full text-sm border ${
                                        formData.roles.includes(role.id)
                                            ? "bg-purple-100 border-purple-300 text-purple-700"
                                            : "bg-gray-50 border-gray-200 text-gray-600"
                                    }`}
                                >
                                    {role.name}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                            Application Access
                        </label>
                        <div className="space-y-2">
                            {applications.map((app) => {
                                const selected = formData.applications.find(
                                    (a) => a.application_id === app.id,
                                );
                                return (
                                    <div
                                        key={app.id}
                                        className="flex items-center gap-3 p-2 border rounded"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={!!selected}
                                            onChange={() =>
                                                toggleApplication(app.id)
                                            }
                                        />
                                        <span className="flex-1 text-sm">
                                            {app.name}
                                        </span>
                                        {selected && (
                                            <select
                                                value={selected.access_type}
                                                onChange={(e) =>
                                                    setAccessType(
                                                        app.id,
                                                        e.target.value,
                                                    )
                                                }
                                                className="text-sm border rounded px-2 py-1"
                                            >
                                                {accessTypes.map((type) => (
                                                    <option
                                                        key={type}
                                                        value={type}
                                                    >
                                                        {type}
                                                    </option>
                                                ))}
                                            </select>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4 border-t">
                        <button
                            type="submit"
                            disabled={processing}
                            className="flex items-center gap-2 bg-[#2563EB] text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                        >
                            <Check size={18} />
                            {processing ? "Saving..." : "Create User"}
                        </button>
                        <button
                            type="button"
                            onClick={() => router.get("/core/users")}
                            className="flex items-center gap-2 bg-gray-200 text-gray-700 px-6 py-2 rounded"
                        >
                            <X size={18} />
                            Cancel
                        </button>
                    </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
