import React, { createContext, useContext, useEffect, useState } from "react";

type Theme = "light" | "dark" | "system";

interface ThemeContextType {
    theme: Theme;
    setTheme: (theme: Theme) => void;
    resolvedTheme: "light" | "dark";
}
const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export default function ThemeProvider({
    children,
}: {
    children: React.ReactNode;
}) {
    const [theme, setTheme] = useState<Theme>(() => {
        const stored = localStorage.getItem("theme") as Theme;
        return stored || "system";
    });

    const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(
        "light",
    );

    useEffect(() => {
        const root = document.documentElement;
        const isDark = () => {
            if (theme === "system") {
                return window.matchMedia("(prefers-color-scheme: dark)")
                    .matches;
            }
            return theme === "dark";
        };
        const dark = isDark();
        root.classList.toggle("dark", dark);
        setResolvedTheme(dark ? "dark" : "light");
        localStorage.setItem("theme", theme);
    }, [theme]);

    return (
        <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) throw new Error("useTheme must be used within ThemeProvider");
    return context;
}
