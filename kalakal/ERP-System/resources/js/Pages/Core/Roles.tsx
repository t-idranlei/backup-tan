import React from "react";
import { router } from "@inertiajs/react";
import AuthenticatedLayout from "../../Layouts/AuthenticatedLayout";
import { PageProps, Role } from "../../types";
import { Edit, KeyRound, Plus, Trash2 } from "lucide-react";

interface RolesProps extends PageProps {
    roles: Role[];
}

export default function Roles({ auth, roles }: RolesProps) {
    const handleDelete = (id: number, name: string, usersCount?: number) => {
        if (usersCount && usersCount > 0) {
            alert(`Cannot delete "${name}" — it is assigned to ${usersCount} user(s).`);
            return;
        }
        if (confirm(`Delete role "${name}"?`)) {
            router.delete(`/core/roles/${id}`);
        }
    };

    return (
        <AuthenticatedLayout auth={auth}>
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-2xl font-bold text-[#1e3a5f]">Roles</h1>
                <button
                    onClick={() => router.get("/core/roles/create")}
                    className="flex items-center gap-2 bg-[#2563EB] text-white px-4 py-2 rounded-lg hover:bg-blue-700"
                >
                    <Plus size={18} />
                    Create Role
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {roles.map((role) => (
                    <div
                        key={role.id}
                        className="bg-white rounded-lg shadow p-6"
                    >
                        <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <KeyRound size={20} className="text-purple-600" />
                                <h3 className="font-semibold text-lg">
                                    {role.name}
                                </h3>
                            </div>
                            <span
                                className={`text-xs px-2 py-1 rounded ${role.is_active !== false ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                            >
                                {role.is_active !== false ? "Active" : "Inactive"}
                            </span>
                        </div>
                        <p className="text-sm text-gray-500 mb-1">
                            <span className="font-medium">Slug:</span>{" "}
                            {role.slug}
                        </p>
                        <p className="text-sm text-gray-600 mb-4">
                            {role.description || "No description"}
                        </p>
                        <div className="flex items-center justify-between">
                            <span className="text-xs bg-purple-50 text-purple-700 px-2 py-1 rounded-full">
                                {role.users_count ?? 0} users
                            </span>
                            <div className="flex gap-2">
                                <button
                                    onClick={() =>
                                        router.get(
                                            `/core/roles/${role.id}/edit`,
                                        )
                                    }
                                    className="text-yellow-600 hover:text-yellow-800"
                                >
                                    <Edit size={16} />
                                </button>
                                <button
                                    onClick={() =>
                                        handleDelete(
                                            role.id,
                                            role.name,
                                            role.users_count,
                                        )
                                    }
                                    className="text-red-600 hover:text-red-800"
                                >
                                    <Trash2 size={16} />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </AuthenticatedLayout>
    );
}
