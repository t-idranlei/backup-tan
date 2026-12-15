import { useState } from "react";

interface Message {
  role: "user" | "assistant";
  text: string;
}

interface Tool {
  Tools: string;
  Category: string;
  ToolStatus?: string;
  Description?: string;
  "Main Use Case"?: string;
}

// ─── Stop words to strip from queries ────────────────────────────────────────
const STOP_WORDS = new Set([
  "how", "can", "i", "what", "is", "are", "the", "a", "an", "to", "for",
  "with", "using", "use", "do", "does", "should", "would", "could", "will",
  "which", "tools", "tool", "best", "good", "help", "me", "my", "and", "or",
  "in", "on", "at", "of", "by", "this", "that", "it", "be", "have", "has",
  "want", "need", "looking", "find", "show", "give", "tell", "about", "any",
  "some", "there", "please", "thanks", "ai",
]);

// ─── Intent → keyword mapping ─────────────────────────────────────────────────
const INTENT_MAP: Record<string, string[]> = {
  automate: ["automate", "automation", "workflow", "zapier", "n8n", "powerautomate"],
  code: ["code", "coding", "developer", "programming", "github", "copilot", "replit"],
  write: ["write", "writing", "content", "essay", "draft", "document", "notion", "grammarly"],
  image: ["image", "photo", "picture", "visual", "design", "media", "dall-e", "midjourney"],
  video: ["video", "create", "media", "suno", "generation"],
  chat: ["chat", "conversation", "assistant", "generative", "chatgpt", "claude", "gemini"],
  summarize: ["summarize", "summary", "tldr", "shorten", "condense"],
  research: ["research", "search", "find", "perplexity", "browse"],
  productivity: ["productivity", "task", "organize", "manage", "notion", "copilot"],
  security: ["security", "safe", "privacy", "compliance", "data", "risk"],
};

// ─── Extract meaningful keywords from natural language ────────────────────────
function extractKeywords(query: string): string[] {
  const words = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "") // strip punctuation
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));

  // Expand via intent map
  const expanded = new Set<string>(words);
  words.forEach((word) => {
    Object.entries(INTENT_MAP).forEach(([intent, synonyms]) => {
      if (synonyms.includes(word) || intent === word) {
        synonyms.forEach((s) => expanded.add(s));
      }
    });
  });

  return [...expanded];
}

// ─── Score a tool against extracted keywords ──────────────────────────────────
function scoreTool(tool: Tool, keywords: string[]): number {
  const fields = [
    tool.Tools?.toLowerCase() ?? "",
    tool.Category?.toLowerCase() ?? "",
    tool.Description?.toLowerCase() ?? "",
    tool["Main Use Case"]?.toLowerCase() ?? "",
  ];

  return keywords.reduce((score, keyword) => {
    if (fields[0].includes(keyword)) return score + 3; // tool name = highest weight
    if (fields[1].includes(keyword)) return score + 2; // category = second
    if (fields[2].includes(keyword)) return score + 1; // description
    if (fields[3].includes(keyword)) return score + 1; // use case
    return score;
  }, 0);
}

// ─── Build conversational response ───────────────────────────────────────────
function buildResponse(query: string, tools: Tool[]): string {
  const keywords = extractKeywords(query);

  if (keywords.length === 0) {
    return `I'm not sure what you're looking for. Try asking something like:\n• "What tools can I use for writing?"\n• "How can I automate workflows?"\n• "Show me coding tools"`;
  }

  const scored = tools
    .map((tool) => ({ tool, score: scoreTool(tool, keywords) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8) // top 8 matches
    .map(({ tool }) => tool);

  // Deduplicate by tool name
  const matched = [
    ...new Map(scored.map((t) => [t.Tools, t])).values(),
  ];

  if (matched.length === 0) {
    return `I couldn't find tools matching "${query}".\n\nTry asking about:\n• A tool name (e.g. "ChatGPT")\n• A category (e.g. "coding")\n• A use case (e.g. "automate workflows")\n• A task (e.g. "write an email")`;
  }

  const parts: string[] = [];
  parts.push(`Here's what I found for your query:\n`);

  const cleared = matched.filter((t) => t.ToolStatus === "Clear for Usage");
  const evaluation = matched.filter((t) => t.ToolStatus === "Evaluation Required");
  const noStatus = matched.filter((t) => !t.ToolStatus);

  if (cleared.length > 0) {
    parts.push(
      `✅ Cleared for use:\n${cleared
        .map((t) => `• ${t.Tools}${t["Main Use Case"] ? ` — ${t["Main Use Case"]}` : ""}`)
        .join("\n")}`
    );
  }

  if (evaluation.length > 0) {
    parts.push(
      `⚠️ Evaluation required:\n${evaluation
        .map((t) => `• ${t.Tools}${t["Main Use Case"] ? ` — ${t["Main Use Case"]}` : ""}`)
        .join("\n")}`
    );
  }

  if (noStatus.length > 0) {
    parts.push(
      `🔍 Matching tools:\n${noStatus
        .map((t) => `• ${t.Tools}${t["Main Use Case"] ? ` — ${t["Main Use Case"]}` : ""}`)
        .join("\n")}`
    );
  }

  return parts.join("\n");
}

// ─── Hook ─────────────────────────────────────────────────────────────────────
export function useConversationalSearch(tools: Tool[]) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      text: `Hi! Ask me anything about the AI tools catalog.\n\nFor example:\n• "How can I automate my workflows?"\n• "What tools help with writing?"\n• "Show me coding tools"\n• "What is ChatGPT used for?"`,
    },
  ]);
  const [input, setInput] = useState("");
  const [isOpen, setIsOpen] = useState(false);

  const sendMessage = () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const response = buildResponse(trimmed, tools);

    setMessages((prev) => [
      ...prev,
      { role: "user", text: trimmed },
      { role: "assistant", text: response },
    ]);
    setInput("");
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") sendMessage();
  };

  return {
    messages,
    input,
    setInput,
    sendMessage,
    handleKeyDown,
    isOpen,
    setIsOpen,
  };
}