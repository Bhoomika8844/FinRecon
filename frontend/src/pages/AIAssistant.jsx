
import { useState } from "react";
import {
  Bot,
  Send,
  Sparkles,
  User,
  FileText,
  RotateCcw,
  LoaderCircle,
} from "lucide-react";

const API_BASE_URL = "http://localhost:8000/api/v1";

const suggestedQuestions = [
  "Why was this invoice flagged?",
  "Explain the price mismatch.",
  "What does the PO say compared with the invoice?",
  "What evidence supports this exception?",
];

export default function AIAssistant() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content:
        "Hello! I'm FinRecon AI Assistant. I can help you understand uploaded purchase orders, goods received notes, vendor invoices and reconciliation discrepancies. What would you like to know?",
      sources: [],
    },
  ]);

  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(text = question) {
    const userQuestion = text.trim();

    if (!userQuestion || loading) return;

    setError("");
    setQuestion("");

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: userQuestion,
        sources: [],
      },
    ]);

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          question: userQuestion,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to get a response from FinRecon AI."
        );
      }

      setMessages((previous) => [
        ...previous,
        {
          role: "assistant",
          content:
            data.answer || "I could not generate an answer for this question.",
          sources: data.sources || [],
          model: data.model,
        },
      ]);
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to the AI Assistant. Please check the backend."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage();
  }

  function clearChat() {
    if (loading) return;

    setMessages([
      {
        role: "assistant",
        content:
          "Hello! I'm FinRecon AI Assistant. Ask me about your uploaded financial documents and reconciliation discrepancies.",
        sources: [],
      },
    ]);

    setError("");
    setQuestion("");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#397C70]">
            <Sparkles size={16} />
            FINANCIAL DOCUMENT INTELLIGENCE
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Assistant
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Ask questions and understand your financial reconciliation
            documents.
          </p>
        </div>

        <button
          onClick={clearChat}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <RotateCcw size={15} />
          New conversation
        </button>
      </div>

      {/* AI STATUS */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCECE7] bg-[#F3F9F7] px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-[#397C70] shadow-sm">
            <Bot size={22} />
          </div>

          <div>
            <p className="text-sm font-semibold text-slate-800">
              FinRecon AI
            </p>
            <p className="text-xs text-slate-500">
              RAG-powered financial document assistant
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-[#397C70]">
          <span className="h-2 w-2 rounded-full bg-[#397C70]" />
          Chat endpoint configured
        </div>
      </div>

      {/* CHAT WORKSPACE */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {/* CHAT HEADER */}
        <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3F0] text-[#397C70]">
            <Sparkles size={20} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-800">
              Ask FinRecon
            </h2>
            <p className="text-xs text-slate-500">
              Answers based on retrieved financial document evidence
            </p>
          </div>
        </div>

        {/* MESSAGES */}
        <div className="max-h-[520px] min-h-[360px] space-y-6 overflow-y-auto bg-[#FAFBFD] p-5 sm:p-7">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex gap-3 ${
                message.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              {message.role === "assistant" && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#397C70] text-white">
                  <Bot size={18} />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                  message.role === "user"
                    ? "rounded-tr-sm bg-[#397C70] text-white"
                    : "rounded-tl-sm border border-slate-200 bg-white text-slate-700 shadow-sm"
                }`}
              >
                <p className="whitespace-pre-wrap text-sm leading-7">
                  {message.content}
                </p>

                {message.role === "assistant" &&
                  message.sources?.length > 0 && (
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                        Retrieved source documents
                      </p>

                      <div className="space-y-2">
                        {message.sources.map((source, sourceIndex) => (
                          <div
                            key={`${source.chunk_id || sourceIndex}`}
                            className="flex items-start gap-2 rounded-lg bg-slate-50 p-2.5"
                          >
                            <FileText
                              size={16}
                              className="mt-0.5 shrink-0 text-[#397C70]"
                            />

                            <div className="min-w-0">
                              <p className="break-all text-xs font-semibold text-slate-700">
                                {source.document_number || "Unknown document"}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-500">
                                {source.document_type || "Document"} ·{" "}
                                {source.vendor_name || "Unknown vendor"}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {message.role === "assistant" && message.model && (
                  <p className="mt-3 text-[11px] text-slate-400">
                    Powered by {message.model}
                  </p>
                )}
              </div>

              {message.role === "user" && (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-600">
                  <User size={18} />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#397C70] text-white">
                <Bot size={18} />
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
                <LoaderCircle size={16} className="animate-spin" />
                FinRecon AI is analyzing your documents...
              </div>
            </div>
          )}
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mx-5 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* SUGGESTED QUESTIONS */}
        <div className="border-t border-slate-100 px-5 py-4">
          <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">
            Suggested questions
          </p>

          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((item) => (
              <button
                key={item}
                onClick={() => sendMessage(item)}
                disabled={loading}
                className="rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-[#397C70] hover:bg-[#F3F9F7] hover:text-[#397C70] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* MESSAGE INPUT */}
        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-3 border-t border-slate-100 bg-white p-4 sm:p-5"
        >
          <input
            type="text"
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            placeholder="Ask about an invoice, PO, GRN or discrepancy..."
            maxLength={2000}
            disabled={loading}
            className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#397C70] focus:bg-white focus:ring-2 focus:ring-[#397C70]/10"
          />

          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#397C70] text-white transition hover:bg-[#285C52] disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
          >
            <Send size={18} />
          </button>
        </form>

        <div className="border-t border-slate-100 px-5 py-3 text-center">
          <p className="text-[11px] leading-5 text-slate-400">
            AI responses explain retrieved evidence. Official reconciliation
            calculations and approval decisions remain controlled by FinRecon.
          </p>
        </div>
      </div>
    </div>
  );
}
