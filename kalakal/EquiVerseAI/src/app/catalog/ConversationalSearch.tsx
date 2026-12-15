import { useRef, useEffect } from "react";
import { MessageCircle, Send, X } from "lucide-react";
import { useData } from "../context/DataContext";
import { useConversationalSearch } from "../../hooks/useConversationalSearch";

interface Tool {
  Tools: string;
  Category: string;
  ToolStatus?: string;
  Description?: string;
  "Main Use Case"?: string;
}

export function ConversationalSearch() {
  const { tools } = useData();
  const {
    messages,
    input,
    setInput,
    sendMessage,
    handleKeyDown,
    isOpen,
    setIsOpen,
  } = useConversationalSearch(tools);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isOpen]);

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className={`h-12 px-4 flex items-center gap-2 rounded-xl border text-sm font-medium transition-all duration-200 ${
          isOpen
            ? "bg-blue-600 text-white border-blue-600"
            : "bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:border-blue-400 hover:text-blue-600"
        }`}
        aria-label="Toggle conversational search"
      >
        <MessageCircle className="size-4" />
        <span className="hidden sm:inline">Ask AI</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 top-14 z-30 w-80 sm:w-96 rounded-2xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-2xl overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-blue-600">
            <div className="flex items-center gap-2 text-white">
              <MessageCircle className="size-4" />
              <span className="text-sm font-semibold">Catalog Assistant</span>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/70 hover:text-white transition-colors"
              aria-label="Close chat"
            >
              <X className="size-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="h-72 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${
                  msg.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap leading-relaxed ${
                    msg.role === "user"
                      ? "bg-blue-600 text-white rounded-br-sm"
                      : "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 rounded-bl-sm"
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            ))}
            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <div className="flex items-center gap-2 px-3 py-3 border-t border-gray-100 dark:border-gray-800">
            <input
              type="text"
              placeholder="Ask about tools, categories, use cases..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              className="flex-1 text-sm bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-200 placeholder-gray-400 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              onClick={sendMessage}
              disabled={!input.trim()}
              className="p-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white transition-colors"
              aria-label="Send message"
            >
              <Send className="size-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
