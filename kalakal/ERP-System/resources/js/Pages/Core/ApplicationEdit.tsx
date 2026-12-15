import React, { useState } from "react";
import { PageProps } from "../../types";
import { router } from "@inertiajs/react";
import AuthenticatedLayout from "../../Layouts/AuthenticatedLayout";
import { ArrowLeft, Check, X } from "lucide-react";

interface ApplicationEditProps extends PageProps {
    application: {
        id: number;
        name: string;
        slug: string;
        icon: string | null;
        description: string | null;
        is_active: boolean;
    };
}
export default function ApplicationEdit({ auth, application }: ApplicationEditProps) {
    const [formData, setFormData] = useState({
        name: application.name,
        slug: application.slug,
        icon: application.icon||"",
        description: application.description||"",
        is_active: application.is_active,
    });
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        router.put(`/core/applications/${application.id}`, formData, {
            onSuccess: () => {
                setProcessing(false);
                router.get("/core/applications");
            },
            onError: (err) => {
                setErrors(err);
                setProcessing(false);
            },
        });
    };

    const handleChange = (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
    ) => {
        const { name, value, type } = e.target;
        setFormData({
            ...formData,
            [name]:
                type === "checkbox"
                    ? (e.target as HTMLInputElement).checked
                    : value,
        });
    };
    return (
        <AuthenticatedLayout auth={auth}>
            <div className="max-w-2xl mx-auto bg-white rounded-lg shadow p-6">
                <div className="flex items-center gap-4 mb-6">
                    <button
                        onClick={() => router.get("/core/applications")}
                        className="text-gray-500 hover:text-gray-700"
                    >
                        <ArrowLeft size={24} />
                    </button>
                    <h1 className="text-2xl font-bold">Edit Application</h1>
                </div>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Name
                        </label>
                        <input
                            type="text"
                            name="name"
                            value={formData.name}
                            onChange={handleChange}
                            className="w-full border rounded px-3 py-2 mt-1 focus:ring-blue-500 focus:border-blue-500"
                        />
                        {errors.name && (
                            <p className="text-red-500 text-sm mt-1">
                                {errors.name}
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Slug
                        </label>
                        <input
                            type="text"
                            name="slug"
                            value={formData.slug}
                            onChange={handleChange}
                            className="w-full border rounded px-3 py-2 mt-1 focus:ring-blue-500 focus:border-blue-500"
                        />
                        {errors.slug && (
                            <p className="text-red-500 text-sm mt-1">
                                {errors.slug}
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Icon
                        </label>
                        <input
                            type="text"
                            name="icon"
                            value={formData.icon}
                            onChange={handleChange}
                            className="w-full border rounded px-3 py-2 mt-1 focus:ring-blue-500 focus:border-blue-500"
                            placeholder="e.g, AppWindow"
                        />
                        {errors.icon && (
                            <p className="text-red-500 text-sm mt-1">
                                {errors.icon}
                            </p>
                        )}
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Description
                        </label>
                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows={4}
                            className="w-full border rounded px-3 py-2 mt-1 focus:ring-blue-500 focus:border-blue-500"
                        />
                        {errors.description && (
                            <p className="text-red-500 text-sm mt-1">
                                {errors.description}
                            </p>
                        )}
                    </div>
                    <div className="flex items-center gap-2">
                        <input
                            type="checkbox"
                            name="is_active"
                            checked={formData.is_active}
                            onChange={handleChange}
                            className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                        />
                        <label className="block text-sm font-medium text-gray-700">
                            Active
                        </label>
                        {errors.is_active && (
                            <p className="text-red-500 text-sm mt-1">
                                {errors.is_active}
                            </p>
                        )}
                    </div>

                    <div className="flex gap-3 pt-4 border-t">
                        <button
                            type="submit"
                            disabled={processing}
                            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:opacity-50 transition"
                        >
                            <Check size={18} />
                            {processing ? "Saving..." : "Update"}
                        </button>
                        <button
                            type="button"
                            onClick={() => router.get("/core/applications")}
                            className="flex items-center gap-2 bg-gray-200 text-gray-700 px-6 py-2 rounded hover:bg-gray-300 transition"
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
