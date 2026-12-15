import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import Papa from "papaparse";

// ─── Interface ────────────────────────────────────────────────────────────────
export interface Tool {
  Tools: string;
  Description: string;
  "Main Use Case": string;
  Link: string;
  Category: string;
}

interface DataContextType {
  tools: Tool[];
  isLoading: boolean;
  error: string | null;
}

// ─── Context ──────────────────────────────────────────────────────────────────
const DataContext = createContext<DataContextType | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────
export function DataProvider({ children }: { children: ReactNode }) {
  const [tools, setTools] = useState<Tool[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Papa.parse(`${import.meta.env.BASE_URL}data/EquiVerseAI-assistants.csv`, {
      download: true,
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      transform: (value) => value.trim(),
      complete: (results) => {
        setTools(results.data as Tool[]);
        setIsLoading(false);
      },
      error: (err) => {
        console.error(err);
        setError("Failed to load tools. Please refresh.");
        setIsLoading(false);
      },
    });
  }, []);

  return (
    <DataContext.Provider value={{ tools, isLoading, error }}>
      {children}
    </DataContext.Provider>
  );
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside <DataProvider>");
  return ctx;
}