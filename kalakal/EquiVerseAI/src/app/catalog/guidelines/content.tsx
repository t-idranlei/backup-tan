import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Search,
  Bot,
  CodeXml,
  ImagePlay,
  ChevronDown,
  PenLine,
  ArrowUpRight,
} from "lucide-react";
import { Input } from "../../components/ui/input";
import { Card, CardContent } from "../../components/ui/card";
import { useSearchParams } from "react-router-dom";

interface GuidelineRules {
  Category: string;
  Tools: string;
  RuleDescription: string;
  RuleType: string;
}

interface ToolStatus {
  Tool: string;
  Category: string;
  ToolStatus: string;
}

interface CategoryConfig {
  key: string;
  label: string;
  Icon: React.ElementType;
}

interface ContentProps {
  guidelineRules: GuidelineRules[];
  toolStatuses: ToolStatus[];
}

const categories: CategoryConfig[] = [
  { key: "Generative AI", label: "Generative AI", Icon: Bot },
  { key: "Code & Automate", label: "Coding & Automation", Icon: CodeXml },
  {
    key: "AI Writing & Productivity",
    label: "AI Writing & Productivity",
    Icon: PenLine,
  },
  { key: "Create Media", label: "Media Creation", Icon: ImagePlay },
];

const ruleColor: Record<string, string> = {
  "Data Rule": "bg-green-50 text-green-700",
  "Review Required": "bg-blue-50 text-blue-700",
  Risky: "bg-amber-50 text-amber-700",
  Prohibited: "bg-red-50 text-red-700",
  "Special Case": "bg-indigo-50 text-indigo-700",
};

const toolBadge: Record<string, string> = {
  "Clear for Usage": "bg-green-100 text-green-800",
  "Evaluation Required": "bg-amber-100 text-amber-800",
};

const ruleLegend = [
  { icon: "✅", label: "Data rule" },
  { icon: "🔵", label: "Review required" },
  { icon: "⚠️", label: "Risky" },
  { icon: "🚫", label: "Prohibition" },
  { icon: "🟣", label: "Special Case" },
];

const statusSortOrder: Record<string, number> = {
  "Clear for Usage": 0,
  "Evaluation Required": 1,
};

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-700">
      <span className="font-medium text-gray-500 dark:text-gray-200 uppercase tracking-wide text-xs">
        Legend:
      </span>

      <span className="flex items-center gap-1.5 dark:text-gray-200">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-green-400 text-xs font-medium bg-green-100 text-green-800">
          <span className="size-1.5 rounded-full bg-green-400 inline-block" />
          ChatGPT
        </span>
        Cleared for use
      </span>

      <span className="flex items-center gap-1.5 dark:text-gray-200">
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-amber-400 text-xs font-medium bg-amber-100 text-amber-800">
          <span className="size-1.5 rounded-full bg-amber-400 inline-block" />
          ChatGPT
        </span>
        Evaluation Required
      </span>

      <span className="text-gray-300 dark:text-white">|</span>

      {ruleLegend.map(({ icon, label }) => (
        <span
          key={label}
          className="flex items-center gap-1.5 dark:text-gray-200"
        >
          <span className="text-base ">{icon}</span> {label}
        </span>
      ))}
    </div>
  );
}

function Content({ guidelineRules, toolStatuses }: ContentProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const toolFromUrl = searchParams.get("tool") ?? "";
  const toolNameRef = useRef<HTMLDivElement>(null);

  // ✅ Updated: returns { text, link } for each category
  const getPolicyReference = (label: string): { text: string; link: string } => {
    const references: Record<string, { text: string; link: string }> = {
      "Generative AI": {
        text: "EQUISERVE AI Use Policy v1.0 • Sec 2.1 ref: PL-01-52, PL-01-58",
        link: "https://drive.google.com/file/d/1w-vjYmhzDgIPCWhMtvCQo1cSaqDiRcBu/view?usp=drive_link", 
      },
      "Coding & Automation": {
        text: "EQUISERVE AI Use Policy v1.0 • Sec 2.2 ref: PL-01-71 • sec. 4",
        link: "https://drive.google.com/file/d/1QQQcSaFn38Kdpw48UMv_za55kVI8Blp6/view?usp=drive_link", 
      },
      "AI Writing & Productivity": {
        text: "EQUISERVE AI Use Policy v1.0 • Sec 2.3 ref: PL-01-51",
        link: "https://drive.google.com/file/d/1mnT4hFBQBjZdv5n5DSheP1M_QAna8KmE/view?usp=drive_link", 
      },
      "Media Creation": {
        text: "EQUISERVE AI Use Policy v1.0 • Sec 2.4 ref: PL-01-39 • sec. 2",
        link: "https://drive.google.com/file/d/1jylDXyUDfBzCBXWxj_JojBEt8V2PG7Xk/view?usp=drive_link", 
      },
    };
    return references[label] || { 
      text: "EQUISERVE AI Policy v1.0", 
      link: "https://drive.google.com/drive/folders/1WK9pk9UZrs8LaQlXzfRLjTEds5VxFzLy" 
    };
  };

  useEffect(() => {
    const toolFromUrl = searchParams.get("tool");
    if (toolFromUrl) {
      setSearchQuery(decodeURIComponent(toolFromUrl));
    }
  }, [searchParams]);

  useEffect(() => {
    const toolToScroll = location.state?.scrollToTool;
    const element = toolNameRef.current;
    
    if (toolToScroll && element) {
      setTimeout(() => {
        element.scrollIntoView({
          behavior: 'smooth', 
          block: 'start' 
        });
        
        setTimeout(() => {
          window.scrollBy({
            top: 200, 
            behavior: 'smooth'
          });
        }, 400);
      }, 200);
    }
  }, [location]);

  const filteredTools = toolStatuses.filter((tool) => {
    const query = searchQuery.toLowerCase();

    if (searchQuery === "") return true;

    return (
      (tool.Tool && tool.Tool.toLowerCase().includes(query)) ||
      (tool.Category && tool.Category.toLowerCase().includes(query))
    );
  });

  return (
    <section className="px-6 py-10">
      <div ref={toolNameRef} className="mx-auto max-w-7xl space-y-8">
        <Legend />

        <div className="max-w-2xl mx-auto relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-5 text-gray-400" />
          <Input
            type="text"
            placeholder="Search by tool name or category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 h-12"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-start">
          {categories.map(({ key, label, Icon }) => {
            const catTools = filteredTools.filter((t) =>
              t.Category.split(",")
                .map((c) => c.trim())
                .includes(key),
            );

            const catRules = guidelineRules.filter((r) =>
              r.Category.split(",")
                .map((c) => c.trim())
                .includes(key),
            );

            if (catTools.length === 0) return null;

            const shouldAutoExpand =
              toolFromUrl !== "" &&
              catTools.some(
                (t) =>
                  t.Tool.toLowerCase() ===
                  decodeURIComponent(toolFromUrl).toLowerCase(),
              );

            return (
              <CategoryCard
                key={key}
                label={label}
                Icon={Icon}
                tools={catTools}
                rules={catRules}
                defaultExpanded={shouldAutoExpand}
                policyRef={getPolicyReference(label)}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

function CategoryCard({
  label,
  Icon,
  tools,
  rules,
  defaultExpanded = false,
  policyRef,
}: {
  label: string;
  Icon: React.ElementType;
  tools: ToolStatus[];
  rules: GuidelineRules[];
  defaultExpanded?: boolean;
  policyRef?: { text: string; link: string };
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const sortedTools = [...tools].sort(
    (a, b) =>
      (statusSortOrder[a.ToolStatus] ?? 99) -
      (statusSortOrder[b.ToolStatus] ?? 99),
  );
  useEffect(() => {
    if (defaultExpanded && cardRef.current) {
      setTimeout(() => {
        cardRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }, 300);
    }
  }, [defaultExpanded]);
  return (
    <Card className="border border-gray-200 rounded-xl">
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-2 font-medium text-sm text-blue-900 dark:text-blue-400">
          <Icon className="size-4" />
          {label}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {sortedTools.map((tool) => (
            <span
              key={tool.Tool}
              className={`text-xs px-2 py-0.5 rounded-full font-medium
                ${toolBadge[tool.ToolStatus] ?? "bg-gray-100 text-gray-600"}`}
            >
              {tool.Tool}
            </span>
          ))}
        </div>

        <div className="border-t pt-2">
          <button
            onClick={() => setExpanded(!expanded)}
            className="w-full flex items-center justify-between
             text-[10px] uppercase tracking-wide text-gray-400 
             hover:text-gray-600 transition-colors"
          >
            AI Safety Standards
            <ChevronDown
              className={`size-3 transition-transform duration-200 
                  ${expanded ? "rotate-180" : ""}`}
            />
          </button>
          {expanded && (
            <>
              <div className="space-y-2 mt-2">
                {rules.map((rule, i) => (
                  <div
                    key={i}
                    className={`rounded text-xs px-3 py-2 leading-snug
                      ${ruleColor[rule.RuleType] ?? "bg-gray-50 text-gray-600"}`}
                  >
                    {rule.RuleDescription}
                  </div>
                ))}
              </div>

              {policyRef && (
                <div className="mt-3 pt-2 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between">
                  <p className="text-[10px] text-gray-400 dark:text-gray-500 italic">
                    📄 {policyRef.text}
                  </p>
                  <a
                    href={policyRef.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[10px] text-blue-500 hover:underline dark:text-blue-400 flex items-center gap-1 transition-colors"
                  >
                    View Policy
                    <ArrowUpRight className="size-3" />
                  </a>
                </div>
              )}
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default Content;