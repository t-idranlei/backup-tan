import { router } from "@inertiajs/react";
import {
    ChartBar,
    Lock,
    RefreshCw,
    ShieldCheck,
    User,
    Users,
} from "lucide-react";
import React, { useState } from "react";
import "../../../css/login.css";
import ThemeToggle from "@/Components/ThemeToggle";

export default function Login() {
    const [formData, setFormData] = useState({
        username: "",
        password: "",
        remember: false,
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [processing, setProcessing] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setProcessing(true);
        setErrors({});

        router.post("/login", formData, {
            preserveState: false,
            replace: true,
            onSuccess: () => {
                setProcessing(false);
                window.location.href = "/dashboard";
            },
            onError: (err) => {
                setErrors(err);
                setProcessing(false);
            },
        });
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value, type, checked } = e.target;
        setFormData({
            ...formData,
            [name]: type === "checkbox" ? checked : value,
        });
    };

    return (
        <div className="login-container">
            <div className="login-left">
                <div className="login-wrapper">
                    <div className="login-theme-toggle">
                        <ThemeToggle />
                    </div>
                    <div className="login-card">
                        <div className="login-logo-wrapper">
                            {/* <h1 className="login-logo">EquiSuite</h1> */}
                            <img src="/equiserve_blue_logo.png" alt="EquiSuite" className="login-logo-img" />
                            <p className="login-subtitle">
                                Enterprise Resource Planning
                            </p>
                        </div>

                        {/* <h2 className="login-welcome">Welcome</h2> */}
                        <p className="login-description">
                            Sign in to your account
                        </p>

                        <form onSubmit={handleSubmit} className="login-form">
                            <div className="login-field">
                                <label
                                    htmlFor="username"
                                    className="login-label"
                                >
                                    Username
                                </label>
                                <div className="login-input-wrapper">
                                    <User
                                        size={18}
                                        className="login-input-icon"
                                    />
                                    <input
                                        type="text"
                                        id="username"
                                        name="username"
                                        value={formData.username}
                                        onChange={handleChange}
                                        className="login-input"
                                        placeholder="Enter username"
                                    />
                                </div>
                                {errors.username && (
                                    <p className="login-error">
                                        {errors.username}
                                    </p>
                                )}
                            </div>
                            <div className="login-field">
                                <label
                                    htmlFor="password"
                                    className="login-label"
                                >
                                    Password
                                </label>
                                <div className="login-input-wrapper">
                                    <Lock
                                        size={18}
                                        className="login-input-icon"
                                    />
                                    <input
                                        type="password"
                                        id="password"
                                        name="password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        className="login-input"
                                        placeholder="Enter password"
                                    />
                                </div>
                                {errors.password && (
                                    <p className="login-error">
                                        {errors.password}
                                    </p>
                                )}
                            </div>

                            <div className="login-remember">
                                <input
                                    type="checkbox"
                                    id="remember"
                                    name="remember"
                                    checked={formData.remember}
                                    onChange={handleChange}
                                    className="login-checkbox"
                                />
                                <label
                                    htmlFor="remember"
                                    className="login-remember-label"
                                >
                                    Remember me on this device
                                </label>
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="login-btn"
                            >
                                {processing ? "Logging in..." : "LOGIN"}
                            </button>
                        </form>
                    </div>
                </div>
            </div>

            <div className="login-right">
                <div className="login-right-content">
                    <div className="login-footer">
                        EquiServe - ERP Platform - v0
                    </div>
                    <h1 className="login-right-title">WELCOME TO EQUISUITE</h1>
                    <p className="login-right-tagline">
                        One Platform, Every Department.
                    </p>
                    <p className="login-right-text">
                        Unified, secured, and centralized access to EquiServe's
                        business applications and departmental portals — From
                        Finance, HR, to Procurement, IT, and other enterprise
                        services.
                    </p>

                    <div className="login-features">
                        <div className="login-feature">
                            <ChartBar
                                size={20}
                                className="login-feature-icon"
                            />
                            <span className="login-feature-text">
                                Unified access across all departments
                            </span>
                        </div>
                        <div className="login-feature">
                            <Users size={20} className="login-feature-icon" />
                            <span className="login-feature-text">
                                Role-based access &amp; permissions
                            </span>
                        </div>
                        <div className="login-feature">
                            <ShieldCheck
                                size={20}
                                className="login-feature-icon"
                            />
                            <span className="login-feature-text">
                                Enterprise-grade security
                            </span>
                        </div>
                        <div className="login-feature">
                            <RefreshCw
                                size={20}
                                className="login-feature-icon"
                            />
                            <span className="login-feature-text">
                                Centralized business applications
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
