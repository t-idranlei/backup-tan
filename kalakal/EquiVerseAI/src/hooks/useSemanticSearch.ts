import { useState, useCallback, useRef, useEffect } from "react";
import { preloadModel, getModel } from "../lib/modelLoader";
import { type Tool } from "../app/context/DataContext";

function cosineSimilarity(a: number[], b: number[]): number {
  const dot = a.reduce((sum, val, i) => sum + val * b[i], 0);
  const magA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
  const magB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
  if (magA === 0 || magB === 0) return 0;
  return dot / (magA * magB);
}

function toolToText(tool: Tool): string {
  return [tool.Tools, tool.Category, tool.Description, tool["Main Use Case"]]
    .filter(Boolean)
    .join(" ");
}

function keywordSearch(query: string, tools: Tool[]): Tool[] {
  const q = query.toLowerCase();
  return tools.filter(
    (tool) =>
      tool.Tools?.toLowerCase().includes(q) ||
      tool.Description?.toLowerCase().includes(q) ||
      tool["Main Use Case"]?.toLowerCase().includes(q)
  );
}

function mergeResults(
  semanticResults: Tool[],
  keywordResults: Tool[]
): Tool[] {
  const seen = new Set<string>();
  const merged: Tool[] = [];

  // Semantic results first — highest relevance
  semanticResults.forEach((tool) => {
    if (!seen.has(tool.Tools)) {
      seen.add(tool.Tools);
      merged.push(tool);
    }
  });

  // Keyword results fill in anything semantic missed
  keywordResults.forEach((tool) => {
    if (!seen.has(tool.Tools)) {
      seen.add(tool.Tools);
      merged.push(tool);
    }
  });

  return merged;
}

export function useSemanticSearch(tools: Tool[]) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isModelReady, setIsModelReady] = useState(false);
  const [isModelLoading, setIsModelLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [filteredTools, setFilteredTools] = useState<Tool[]>([]);

  const toolEmbeddingsRef = useRef<{ tool: Tool; embedding: number[] }[]>([]);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setFilteredTools(tools);
  }, [tools]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const computeEmbeddings = useCallback(
    async (model: any) => {
      const embeddings = await Promise.all(
        tools.map(async (tool) => {
          const text = toolToText(tool);
          const output = await model(text, {
            pooling: "mean",
            normalize: true,
          });
          return {
            tool,
            embedding: Array.from(output.data as Float32Array),
          };
        }),
      );
      toolEmbeddingsRef.current = embeddings;
    },
    [tools],
  );

  const initModel = useCallback(async () => {
    const existing = getModel();
    if (existing) {
      // Already preloaded — just compute embeddings
      setIsModelLoading(true);
      try {
        await computeEmbeddings(existing);
        setIsModelReady(true);
      } finally {
        setIsModelLoading(false);
      }
      return;
    }

    setIsModelLoading(true);
    try {
      await preloadModel();
      const model = getModel();
      if (model) {
        await computeEmbeddings(model);
        setIsModelReady(true);
      }
    } catch (err) {
      console.error("Failed to initialize model:", err);
    } finally {
      setIsModelLoading(false);
    }
  }, [computeEmbeddings]);

   const searchWithEmbeddings = useCallback(async (query: string) => {
    const model = getModel();

    // 👇 Always run keyword search immediately
    const keywordResults = keywordSearch(query, tools);

    // 👇 If model not ready, just use keyword results
    if (!model || toolEmbeddingsRef.current.length === 0) {
      setFilteredTools(keywordResults);
      return;
    }

    setIsSearching(true);
    try {
      const queryOutput = await model(query, {
        pooling: "mean",
        normalize: true,
      });
      const queryEmbedding = Array.from(queryOutput.data as Float32Array);

      const semanticResults = toolEmbeddingsRef.current
        .map(({ tool, embedding }) => ({
          tool,
          score: cosineSimilarity(queryEmbedding, embedding),
        }))
        .filter(({ score }) => score > 0.25)
        .sort((a, b) => b.score - a.score)
        .map(({ tool }) => tool);

      // 👇 Merge semantic + keyword
      setFilteredTools(mergeResults(semanticResults, keywordResults));
    } catch (err) {
      console.error("Semantic search failed, using keyword:", err);
      setFilteredTools(keywordResults); // graceful fallback
    } finally {
      setIsSearching(false);
    }
  }, [tools]);

 const handleSearchChange = useCallback(
    (query: string) => {
      setSearchQuery(query);

      if (query.trim() === "") {
        setFilteredTools(tools);
        return;
      }
      const immediate = keywordSearch(query, tools);
      setFilteredTools(immediate);

      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        searchWithEmbeddings(query);
      }, 500);
    },
    [tools, searchWithEmbeddings]
  );

  return {
    searchQuery,
    handleSearchChange,
    filteredTools,
    isModelReady,
    isModelLoading,
    isSearching,
    initModel,
  };
}
