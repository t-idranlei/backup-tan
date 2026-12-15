import React, { useState } from "react";
import { router } from "@inertiajs/react";
import AuthenticatedLayout from "../../Layouts/AuthenticatedLayout";
import { PageProps, Role } from "../../types";
import { ArrowLeft, Check, X } from "lucide-react";

interface RoleEditProps extends PageProps {
    role: Role;
}

export default function RoleEdit({ auth, role }: RoleEditProps) {
    const [formData, setFormData] = useState({
        name: role.name,
        slug: role.slug,
        description: role.description || "",
        is_active: role.is_active !== false,
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        router.put(`/core/roles/${role.id}`, formData, {
            onError: (err) => {
                setErrors(err as Record<string, string>);
                setProcessing(false);
            },
            onFinish: () => setProcessing(false),
        });
    };

    return (
        <AuthenticatedLayout auth={auth}>
            <div className="max-w-2xl mx-auto bg-white rounded-lg shadow p-6">
                <div className="flex items-center gap-4 mb-6">
                    <button
                        onClick={() => router.get("/core/roles")}
                        className="text-gray-500 hover:text-gray-700"
                    >
                        <ArrowLeft size={24} />
                    </button>
                    <h1 className="text-2xl font-bold">Edit Role</h1>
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
                                setFormData({
                                    ...formData,
                                    name: e.target.value,
                                })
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
                            Slug
                        </label>
                        <input
                            type="text"
                            value={formData.slug}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    slug: e.target.value,
                                })
                            }
                            className="w-full border rounded px-3 py-2 mt-1"
                            required
                        />
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Description
                        </label>
                        <textarea
                            value={formData.description}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    description: e.target.value,
                                })
                            }
                            rows={3}
                            className="w-full border rounded px-3 py-2 mt-1"
                        />
                    </div>

                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            checked={formData.is_active}
                            onChange={(e) =>
                                setFormData({
                                    ...formData,
                                    is_active: e.target.checked,
                                })
                            }
                            className="w-4 h-4"
                        />
                        <label className="text-sm font-medium text-gray-700">
                            Active
                        </label>
                    </div>

                    <div className="flex gap-3 pt-4 border-t">
                        <button
                            type="submit"
                            disabled={processing}
                            className="flex items-center gap-2 bg-[#2563EB] text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
                        >
                            <Check size={18} />
                            {processing ? "Saving..." : "Update Role"}
                        </button>
                        <button
                            type="button"
                            onClick={() => router.get("/core/roles")}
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
