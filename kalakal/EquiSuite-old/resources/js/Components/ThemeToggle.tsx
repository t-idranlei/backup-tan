import { useTheme } from "@/context/ThemeContext";
import { Monitor, Moon, Sun } from "lucide-react";
import React from "react";

export default function ThemeToggle() {
    const { theme, setTheme } = useTheme();

    const options = [
        { value: "light", icon: Sun, label: "light" },
        { value: "system", icon: Monitor, label: "system" },
        { value: "dark", icon: Moon, label: "dark" },
    ];

    return (
        <div className="theme-toggle">
            {options.map(({ value, icon: Icon, label }) => (
                <button
                    key={value}
                    onClick={() =>
                        setTheme(value as "light" | "dark" | "system")
                    }
                    className={`theme-toggle-btn ${theme === value ? "active" : ""}`}
                    title={label}
                >
                    <Icon size={18} />
                </button>
            ))}
        </div>
    );
}
