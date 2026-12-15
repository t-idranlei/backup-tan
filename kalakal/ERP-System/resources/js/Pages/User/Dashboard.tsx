import React, { useState } from "react";
import { router } from "@inertiajs/react";
import AuthenticatedLayout from "../../Layouts/AuthenticatedLayout";
import { Application, AppRequest, PageProps } from "../../types";
import {
    AppWindow,
    CheckCircle,
    Clock,
    FileText,
    Plus,
    Send,
    XCircle,
} from "lucide-react";

interface UserDashboardProps extends PageProps {
    requests: AppRequest[];
    applications: Application[];
}

const iconMap: Record<string, React.ReactNode> = {
    Users: <AppWindow size={24} className="text-blue-600" />,
    ClipboardList: <FileText size={24} className="text-blue-600" />,
    FileText: <FileText size={24} className="text-blue-600" />,
};

export default function UserDashboard({
    auth,
    requests,
    applications,
}: UserDashboardProps) {
    const [selectedApp, setSelectedApp] = useState("");
    const [remarks, setRemarks] = useState("");
    const [processing, setProcessing] = useState(false);

    const handleSubmitRequest = (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedApp) return;

        setProcessing(true);
        router.post(
            "/core/access-requests",
            { application_id: selectedApp, remarks },
            {
                onFinish: () => {
                    setProcessing(false);
                    setSelectedApp("");
                    setRemarks("");
                },
            },
        );
    };

    const statusColor = (status: string) => {
        switch (status) {
            case "Approved":
                return "bg-green-100 text-green-700";
            case "Rejected":
                return "bg-red-100 text-red-700";
            default:
                return "bg-yellow-100 text-yellow-700";
        }
    };

    return (
        <AuthenticatedLayout auth={auth}>
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-[#1e3a5f]">
                    My Dashboard
                </h1>
                <p className="text-gray-500 text-sm mt-1">
                    Request application access and track approval status
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                <div className="lg:col-span-1 bg-white rounded-lg shadow p-6">
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Plus size={18} />
                        Request Access
                    </h2>
                    <form onSubmit={handleSubmitRequest} className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Application
                            </label>
                            <select
                                value={selectedApp}
                                onChange={(e) =>
                                    setSelectedApp(e.target.value)
                                }
                                className="w-full border rounded-lg px-3 py-2 text-sm"
                                required
                            >
                                <option value="">Select application</option>
                                {applications.map((app) => (
                                    <option key={app.id} value={app.id}>
                                        {app.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">
                                Remarks (optional)
                            </label>
                            <textarea
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                                rows={3}
                                className="w-full border rounded-lg px-3 py-2 text-sm"
                                placeholder="Reason for access request..."
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full flex items-center justify-center gap-2 bg-[#2563EB] text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                        >
                            <Send size={16} />
                            {processing ? "Submitting..." : "Submit Request"}
                        </button>
                    </form>
                </div>

                <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Clock size={18} />
                        My Requests
                    </h2>
                    {requests.length === 0 ? (
                        <p className="text-gray-400 text-sm">
                            No access requests yet.
                        </p>
                    ) : (
                        <div className="space-y-4">
                            {requests.map((req) => (
                                <div
                                    key={req.id}
                                    className="border rounded-lg p-4"
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className="flex items-center gap-2">
                                            {iconMap[
                                                req.application?.icon || ""
                                            ] || (
                                                <AppWindow
                                                    size={20}
                                                    className="text-blue-600"
                                                />
                                            )}
                                            <span className="font-medium">
                                                {req.application?.name}
                                            </span>
                                        </div>
                                        <span
                                            className={`text-xs px-2 py-1 rounded-full ${statusColor(req.status)}`}
                                        >
                                            {req.status}
                                        </span>
                                    </div>
                                    {req.approvals && req.approvals.length > 0 && (
                                        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                                            {req.approvals
                                                .sort(
                                                    (a, b) =>
                                                        a.level - b.level,
                                                )
                                                .map((approval) => (
                                                    <div
                                                        key={approval.id}
                                                        className="text-center p-2 bg-gray-50 rounded text-xs"
                                                    >
                                                        <p className="font-medium text-gray-600">
                                                            Level{" "}
                                                            {approval.level}
                                                        </p>
                                                        <p
                                                            className={`mt-1 ${statusColor(approval.status)} px-1 py-0.5 rounded`}
                                                        >
                                                            {approval.status}
                                                        </p>
                                                    </div>
                                                ))}
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
                <h2 className="text-lg font-semibold mb-4">Available Applications</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {applications.map((app) => (
                        <div
                            key={app.id}
                            className="border rounded-lg p-4 hover:border-blue-300 transition"
                        >
                            <div className="flex items-center gap-3 mb-2">
                                {iconMap[app.icon || ""] || (
                                    <AppWindow
                                        size={24}
                                        className="text-blue-600"
                                    />
                                )}
                                <h3 className="font-semibold">{app.name}</h3>
                            </div>
                            <p className="text-sm text-gray-500">
                                {app.description}
                            </p>
                            <span
                                className={`inline-block mt-2 text-xs px-2 py-1 rounded ${app.is_active ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}
                            >
                                {app.is_active ? "Active" : "Inactive"}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
