import React, { useState } from "react";
import { router } from "@inertiajs/react";
import AuthenticatedLayout from "../../Layouts/AuthenticatedLayout";
import { PageProps, Paginated, Role, User } from "../../types";
import { Edit, Plus, Search, Trash2, UserPlus } from "lucide-react";

interface UserRow extends User {
    role_names?: string;
    applications?: { id: number; name: string; access_type: string }[];
}

interface UsersProps extends PageProps {
    users: Paginated<UserRow>;
    roles: Role[];
    filters: { search?: string; status?: string };
}

export default function Users({ auth, users, roles, filters }: UsersProps) {
    const [search, setSearch] = useState(filters.search || "");
    const [status, setStatus] = useState(filters.status || "");

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get("/core/users", { search, status }, { preserveState: true });
    };

    const handleDelete = (id: number, name: string) => {
        if (confirm(`Delete user "${name}"?`)) {
            router.delete(`/core/users/${id}`);
        }
    };

    return (
        <AuthenticatedLayout auth={auth}>
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                <h1 className="text-2xl font-bold text-[#1e3a5f]">Users</h1>
                <button
                    onClick={() => router.get("/core/users/create")}
                    className="flex items-center gap-2 bg-[#2563EB] text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                    <UserPlus size={18} />
                    Add User
                </button>
            </div>

            <form
                onSubmit={handleSearch}
                className="bg-white rounded-lg shadow p-4 mb-6 flex flex-wrap gap-3"
            >
                <div className="flex-1 min-w-[200px] relative">
                    <Search
                        size={16}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by name or email..."
                        className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm"
                    />
                </div>
                <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="border rounded-lg px-3 py-2 text-sm"
                >
                    <option value="">All Status</option>
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                </select>
                <button
                    type="submit"
                    className="bg-gray-100 px-4 py-2 rounded-lg text-sm hover:bg-gray-200"
                >
                    Filter
                </button>
            </form>

            <div className="bg-white rounded-lg shadow overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-gray-50 border-b">
                        <tr>
                            <th className="text-left px-4 py-3 font-medium text-gray-600">
                                Name
                            </th>
                            <th className="text-left px-4 py-3 font-medium text-gray-600">
                                Email
                            </th>
                            <th className="text-left px-4 py-3 font-medium text-gray-600">
                                Roles
                            </th>
                            <th className="text-left px-4 py-3 font-medium text-gray-600">
                                Applications
                            </th>
                            <th className="text-left px-4 py-3 font-medium text-gray-600">
                                Status
                            </th>
                            <th className="text-right px-4 py-3 font-medium text-gray-600">
                                Actions
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.data.map((user) => (
                            <tr key={user.id} className="border-b hover:bg-gray-50">
                                <td className="px-4 py-3">
                                    <div className="flex items-center gap-2">
                                        <div className="w-8 h-8 rounded-full bg-[#2563EB] text-white flex items-center justify-center text-xs font-semibold">
                                            {user.name.charAt(0).toUpperCase()}
                                        </div>
                                        {user.name}
                                    </div>
                                </td>
                                <td className="px-4 py-3 text-gray-600">
                                    {user.email}
                                </td>
                                <td className="px-4 py-3">
                                    <span className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded">
                                        {user.role_names || "—"}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex flex-wrap gap-1">
                                        {user.applications?.map((app) => (
                                            <span
                                                key={app.id}
                                                className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded"
                                            >
                                                {app.name}
                                            </span>
                                        )) || "—"}
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <span
                                        className={`text-xs px-2 py-1 rounded ${user.status === "Active" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                                    >
                                        {user.status || "Active"}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-right">
                                    <div className="flex justify-end gap-2">
                                        <button
                                            onClick={() =>
                                                router.get(
                                                    `/core/users/${user.id}/edit`,
                                                )
                                            }
                                            className="text-yellow-600 hover:text-yellow-800"
                                        >
                                            <Edit size={16} />
                                        </button>
                                        <button
                                            onClick={() =>
                                                handleDelete(user.id, user.name)
                                            }
                                            className="text-red-600 hover:text-red-800"
                                        >
                                            <Trash2 size={16} />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        {users.data.length === 0 && (
                            <tr>
                                <td
                                    colSpan={6}
                                    className="px-4 py-8 text-center text-gray-400"
                                >
                                    No users found
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </AuthenticatedLayout>
    );
}
