import { useState } from "react";
import { ArrowUpRight, Search } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Card, CardContent } from "../../components/ui/card";
import { useData } from "../../context/DataContext";
import { useSemanticSearch } from "../../../hooks/useSemanticSearch";
import type { Tool } from "../../context/DataContext";
import { useNavigate } from "react-router-dom";

const modelFilters = [
  "All Tools",
  "Generative AI",
  "Create Media",
  "AI Writing & Productivity",
  "Code & Automate",
];

function content() {
  const { tools, isLoading, error } = useData();
  const {
    searchQuery,
    handleSearchChange,
    filteredTools: semanticFilteredTools,
    isModelReady,
    isModelLoading,
    isSearching,
    initModel,
  } = useSemanticSearch(tools);

  const [activeFilter, setActiveFilter] = useState("All Tools");
  const [selectedTool, setSelectedTool] = useState<Tool | null>(null);
  const navigate = useNavigate();

  if (isLoading)
    return (
      <div className="text-center py-16 text-gray-500">Loading tools...</div>
    );

  if (error)
    return <div className="text-center py-16 text-red-500">{error}</div>;

  if (!Array.isArray(tools) || tools.length === 0) {
    return (
      <div className="text-center py-16">
        <p className="text-gray-500">No tools available.</p>
      </div>
    );
  }
  const filteredTools = semanticFilteredTools.filter(
    (tool) =>
      activeFilter === "All Tools" ||
      tool.Category?.split(",").some((cat) => cat.trim() === activeFilter),
  );

  return (
    <section
      id="content"
      className="bg-linear-to-b from-white to-blue-50 dark:from-gray-950 dark:to-gray-900 mt-8"
    >
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="max-w-2xl mx-auto flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-gray-400 z-10" />
            {(isModelLoading || isSearching) && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <div className="size-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
              </div>
            )}

            <Input
              type="text"
              placeholder={
                isModelLoading
                  ? "Initializing AI search..."
                  : isModelReady
                    ? "Ask anything — e.g. 'help me write faster'..."
                    : "Search tools..."
              }
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onFocus={() => {
                if (!isModelReady && !isModelLoading) initModel();
              }}
              readOnly={isModelLoading}
              className="pl-10 pr-10 h-12 disabled:opacity-60 disabled:cursor-wait"
            />
          </div>
        </div>

        <div className="text-sm text-gray-500 mt-2 mb-4">
          {isSearching
            ? "Finding best matches..."
            : `Found ${filteredTools.length} tool${filteredTools.length !== 1 ? "s" : ""}`}
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          {modelFilters.map((filter) => (
            <Button
              key={filter}
              variant={activeFilter === filter ? "default" : "outline"}
              onClick={() => setActiveFilter(filter)}
              className={
                activeFilter === filter
                  ? "bg-blue-600 hover:bg-blue-800! text-white"
                  : ""
              }
            >
              {filter}
            </Button>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-x-2 gap-y-2">
          {filteredTools.map((tool) => (
            <Card
              key={tool.Tools}
              className="w-48 h-32 transition-shadow border-2 hover:border-[#002F87] dark:hover:border-blue-600 cursor-pointer mx-auto"
              onClick={() => setSelectedTool(tool)}
            >
              <CardContent className="h-full p-7 -m-2! flex flex-col gap-1">
                <div className="flex-1 flex-col gap-1 items-center justify-between">
                  <div className="size-12 rounded-full bg-white dark:bg-gray-400 flex items-center justify-center shrink-0 mx-auto">
                    <img
                      src={`${import.meta.env.BASE_URL}cardLogos/${tool.Tools.toLowerCase().replace(/[^a-z0-9]/g, "")}.png`}
                      alt={tool.Tools}
                      className="size-8 object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        const parent = e.currentTarget.parentElement;
                        if (parent) {
                          const fallback = document.createElement("span");
                          fallback.className = "text-white font-bold text-lg";
                          fallback.textContent = tool.Tools.charAt(0);
                          parent.appendChild(fallback);
                        }
                      }}
                    />
                  </div>
                  <h3 className="font-bold text-gray-900 text-lg dark:text-gray-400">
                    {tool.Tools}
                  </h3>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {selectedTool && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4"
            onClick={() => setSelectedTool(null)}
          >
            <div
              className="bg-white dark:bg-gray-900 rounded-lg max-w-2xl w-full max-h-[80vh] overflow-y-auto p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-8"></div>
                <a
                  href={selectedTool.Link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline dark:text-blue-400 ml-1"
                >
                  <h2 className="text-2xl font-bold text-blue-800! dark:text-blue-400! underline text-center hover:text-blue-500 inline-flex items-center gap-1 hover:underline">
                    {selectedTool.Tools}
                    <ArrowUpRight className="size-5" />
                  </h2>
                </a>
                <button
                  onClick={() => setSelectedTool(null)}
                  className="text-gray-500 hover:text-gray-700 text-2xl w-8 text-right"
                >
                  ✕
                </button>
              </div>
              <div className="flex justify-center mb-4">
                <div className="size-20 rounded-full bg-white dark:bg-gray-400 flex items-center justify-center hover:shadow-md">
                  <a
                    href={selectedTool.Link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline dark:text-blue-400 ml-1"
                  >
                    <img
                      src={`${import.meta.env.BASE_URL}cardLogos/${selectedTool.Tools.toLowerCase().replace(/[^a-z0-9]/g, "")}.png`}
                      alt={selectedTool.Tools}
                      className="size-12 object-contain"
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                        const parent = e.currentTarget.parentElement;
                        if (parent) {
                          const fallback = document.createElement("span");
                          fallback.className =
                            "text-gray-900 dark:text-white font-bold text-2xl";
                          fallback.textContent = selectedTool.Tools.charAt(0);
                          parent.appendChild(fallback);
                        }
                      }}
                    />
                  </a>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300">
                    Description
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedTool.Description}
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300">
                    Applicable in:
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedTool.Category}
                  </p>
                </div>
                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300">
                    Main Use Case
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400">
                    {selectedTool["Main Use Case"]}
                  </p>
                </div>
                {/* <div>
                  <h5 className="font-semibold text-gray-700 dark:text-gray-300">
                    Link:{" "}
                    <a
                      href={selectedTool.Link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline dark:text-blue-400 ml-1"
                    >
                      {selectedTool.Link}
                    </a>
                  </h5>
                </div> */}
                <div>
                  <h5 className="font-semibold text-gray-700 dark:text-gray-300">
                    Guidelines:{" "}
                    <button
                      onClick={() => {
                        setSelectedTool(null);
                        navigate(
                          `/guidelines/?tool=${encodeURIComponent(selectedTool.Tools)}`,
                          {
                            state: { scrollToTool: tools },
                          },
                        );
                      }}
                      className="text-blue-600 hover:underline dark:text-blue-400 ml-1 font-normal"
                    >
                      View guidelines for {selectedTool.Tools}'s use cases →
                    </button>
                  </h5>
                </div>
              </div>
            </div>
          </div>
        )}

        {filteredTools.length === 0 && (
          <p className="text-center text-gray-500 py-16">No tools found.</p>
        )}
      </div>
    </section>
  );
}

export default content;
