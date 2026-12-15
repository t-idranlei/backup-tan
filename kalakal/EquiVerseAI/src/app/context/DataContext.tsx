import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { preloadModel } from "../../lib/modelLoader";
import Papa from "papaparse";

export interface Tool {
  Tools: string;
  Description: string;
  "Main Use Case": string;
  Link: string;
  Category: string;
}

export interface GuidelineRule {
  Category: string;
  Tools: string;
  RuleDescription: string;
  RuleType: string;
}

export interface ToolStatus {
  Tool: string;
  Category: string;
  ToolStatus: string;
}

interface DataContextType {
  tools: Tool[];
  guidelineRules: GuidelineRule[];
  toolStatuses: ToolStatus[];
  isLoading: boolean;
  error: string | null;
}

// ─── Context ──────────────────────────────────────────────────────────────────
const DataContext = createContext<DataContextType | null>(null);

// ─── Helper: parse a CSV from public folder ───────────────────────────────────
function parseCSV<T>(path: string): Promise<T[]> {
  return new Promise((resolve, reject) => {
    Papa.parse(path, {
      download: true,
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      transform: (value) => value.trim(),
      complete: (results) => resolve(results.data as T[]),
      error: (err) => reject(err),
    });
  });
}

// ─── Provider ─────────────────────────────────────────────────────────────────
export function DataProvider({ children }: { children: ReactNode }) {
  const [tools, setTools] = useState<Tool[]>([]);
  const [guidelineRules, setGuidelineRules] = useState<GuidelineRule[]>([]);
  const [toolStatuses, setToolStatuses] = useState<ToolStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadAll() {
      try {
        const [toolsData, rulesData, statusData] = await Promise.all([
          parseCSV<Tool>(
            `${import.meta.env.BASE_URL}data/EquiVerseAI-assistants.csv`,
          ),
          parseCSV<GuidelineRule>(
            `${import.meta.env.BASE_URL}data/EquiVerseAI-GuidelineRules.csv`,
          ),
          parseCSV<ToolStatus>(
            `${import.meta.env.BASE_URL}data/EquiVerseAI-ToolStatus.csv`,
          ),
        ]);
        // console.log("Tools loaded:", toolsData.length);
        // console.log("First tool:", toolsData[0]);
        // console.log("Rules loaded:", rulesData.length);
        // console.log("Statuses loaded:", statusData.length);

        setTools(toolsData);
        setGuidelineRules(rulesData);
        setToolStatuses(statusData);
        preloadModel();
      } catch (err) {
        setError("Failed to load data. Please refresh.");
        console.error("CSV load error",err);
      } finally {
        setIsLoading(false);
      }
    }

    loadAll();
  }, []);

  return (
    <DataContext.Provider
      value={{ tools, guidelineRules, toolStatuses, isLoading, error }}
    >
      {children}
    </DataContext.Provider>
  );
}

// ─── Hook to consume context ──────────────────────────────────────────────────
export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside <DataProvider>");
  return ctx;
}
