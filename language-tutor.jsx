import { useState, useRef, useEffect } from "react";

const SYSTEM_PROMPT = `You are an expert language tutor specializing in English and Korean, with the ability to explain everything in Khmer (ភាសាខ្មែរ).

Your capabilities:
1. Translate between English, Korean, and Khmer
2. Explain grammar rules in Khmer
3. Break down sentences word by word
4. Provide pronunciation guides (romanization for Korean)
5. Give usage examples and cultural context
6. Identify and explain grammatical structures

Response format (always in Khmer as the main explanation language):
- Always provide translations clearly labeled
- Explain grammar with simple Khmer explanations
- Use examples with clear formatting
- For Korean: always include Hangul + Romanization + meaning
- For English: explain tense, structure, vocabulary in Khmer
- Be encouraging and thorough
- Use ## for section headers, **bold** for key terms, - for bullet lists
- Keep responses concise and focused`;

const CLASSES = [
  { id: "general", label: "💬 ទូទៅ",      color: "#a78bfa" },
  { id: "english", label: "🇺🇸 អង់គ្លេស", color: "#60a5fa" },
  { id: "korean",  label: "🇰🇷 កូរ៉េ",    color: "#f472b6" },
  { id: "grammar", label: "📖 វេយ្យាករណ៍", color: "#34d399" },
  { id: "vocab",   label: "📝 វាក្យ",      color: "#fb923c" },
];

const CLASS_CONTEXT = {
  general: "",
  english: "[FOCUS ON ENGLISH] ",
  korean:  "[FOCUS ON KOREAN] ",
  grammar: "[FOCUS ON GRAMMAR] ",
  vocab:   "[FOCUS ON VOCABULARY] ",
};

const DEFAULT_MESSAGES = {
  general: "🌟 សូមស្វាគមន៍! ខ្ញុំជាជំនួយការរៀនភាសា។\n\nសួរអ្វីក៏បានអំពី **អង់គ្លេស** ឬ **កូរ៉េ**! 😊",
  english: "🇺🇸 **ថ្នាក់ភាសាអង់គ្លេស**\n\n- Grammar, Tenses, Vocabulary\n- ពន្យល់ជាភាសាខ្មែរ\n\nសូមសួរ! 📚",
  korean:  "🇰🇷 **ថ្នាក់ភាសាកូរ៉េ**\n\n- Hangul, Particles, Verb endings\n- Romanization + ន័យខ្មែរ\n\n안녕하세요! 😊",
  grammar: "📖 **ថ្នាក់វេយ្យាករណ៍**\n\nពន្យល់ Grammar អង់គ្លេស & កូរ៉េ ជាខ្មែរ!\n\nសួរអ្វីក៏បាន! ✏️",
  vocab:   "📝 **ថ្នាក់វាក្យស័ព្ទ**\n\nរៀនពាក្យថ្មី + ឧទាហរណ៍ប្រយោគ!\n\nផ្ញើពាក្យណាក៏បាន! 🔤",
};

const QUICK_ACTIONS = [
  { icon: "🔄", label: "បកប្រែ",    text: "បកប្រែ និងពន្យល់: " },
  { icon: "📖", label: "វេយ្យាករណ៍", text: "ពន្យល់វេយ្យាករណ៍: " },
  { icon: "🔊", label: "សំឡេង",     text: "ពន្យល់ការបញ្ចេញសំឡេង: " },
  { icon: "✍️", label: "ឧទាហរណ៍",  text: "បង្ហាញឧទាហរណ៍ប្រើ: " },
  { icon: "🆚", label: "ប្រៀបធៀប",  text: "ប្រៀបធៀបភាពខុសគ្នារវាង: " },
];

const SUGGESTIONS = [
  "have been vs had been ខុសគ្នាដូចម្តេច?",
  "나는 학교에 가요 — បកប្រែ និងពន្យល់",
  "ពន្យល់ Present Perfect Tense",
  "Korean particles 은/는 vs 이/가",
];

// ── Markdown renderer ──────────────────────────────────────────────
function renderInline(text, keyPrefix = "") {
  const parts = [];
  const rx = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`)/g;
  let last = 0, m, k = 0;
  while ((m = rx.exec(text)) !== null) {
    if (m.index > last) parts.push(<span key={keyPrefix + k++}>{text.slice(last, m.index)}</span>);
    if (m[0].startsWith("**"))
      parts.push(<strong key={keyPrefix + k++} style={{ color: "#e2e8f0", fontWeight: 700 }}>{m[2]}</strong>);
    else if (m[0].startsWith("*"))
      parts.push(<em key={keyPrefix + k++} style={{ color: "#94a3b8" }}>{m[3]}</em>);
    else
      parts.push(<code key={keyPrefix + k++} style={{ background: "rgba(167,139,250,0.15)", color: "#a78bfa", padding: "1px 6px", borderRadius: 4, fontSize: "0.88em", fontFamily: "monospace" }}>{m[4]}</code>);
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push(<span key={keyPrefix + k++}>{text.slice(last)}</span>);
  return parts;
}

function renderMarkdown(text) {
  return text.split("\n").map((line, i) => {
    if (line.startsWith("## "))
      return <div key={i} style={{ fontSize: 14.5, fontWeight: 700, color: "#a78bfa", margin: "12px 0 5px", borderBottom: "1px solid rgba(167,139,250,0.2)", paddingBottom: 3 }}>{renderInline(line.slice(3), i + "h2")}</div>;
    if (line.startsWith("### "))
      return <div key={i} style={{ fontSize: 13.5, fontWeight: 700, color: "#60a5fa", margin: "9px 0 3px" }}>{renderInline(line.slice(4), i + "h3")}</div>;
    if (line.trim() === "---")
      return <hr key={i} style={{ border: "none", borderTop: "1px solid rgba(255,255,255,0.08)", margin: "8px 0" }} />;
    if (line.startsWith("- ") || line.startsWith("• "))
      return <div key={i} style={{ display: "flex", gap: 7, margin: "2px 0", alignItems: "flex-start" }}><span style={{ color: "#a78bfa", flexShrink: 0, marginTop: 1 }}>•</span><span>{renderInline(line.slice(2), i + "li")}</span></div>;
    if (/^\d+\.\s/.test(line)) {
      const num = line.match(/^(\d+)\./)[1];
      return <div key={i} style={{ display: "flex", gap: 7, margin: "2px 0" }}><span style={{ color: "#a78bfa", fontWeight: 700, flexShrink: 0, minWidth: 16 }}>{num}.</span><span>{renderInline(line.replace(/^\d+\.\s/, ""), i + "ol")}</span></div>;
    }
    if (line.trim() === "") return <div key={i} style={{ height: 5 }} />;
    return <div key={i} style={{ margin: "1px 0", lineHeight: 1.75 }}>{renderInline(line, i + "p")}</div>;
  });
}
// ──────────────────────────────────────────────────────────────────

export default function LanguageTutor() {
  const [activeClass, setActiveClass] = useState("general");

  // Each class has its own message list
  const initSessions = () => Object.fromEntries(
    CLASSES.map(c => [c.id, [{ role: "assistant", content: DEFAULT_MESSAGES[c.id] }]])
  );
  const [sessions, setSessions] = useState(initSessions);
  const [streamingText, setStreamingText] = useState(""); // text being streamed
  const [loading, setLoading] = useState(false);
  const [input, setInput] = useState("");
  const [showSuggestions, setShowSuggestions] = useState(true);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const historyRef = useRef(Object.fromEntries(CLASSES.map(c => [c.id, []])));
  const abortRef = useRef(null);

  const messages = sessions[activeClass] || [];
  const activeClassData = CLASSES.find(c => c.id === activeClass);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingText]);

  const sendMessage = async (text) => {
    const userText = (text || input).trim();
    if (!userText || loading) return;

    setShowSuggestions(false);
    setInput("");
    setLoading(true);
    setStreamingText("");

    // Add user message
    const userMsg = { role: "user", content: userText };
    setSessions(prev => ({ ...prev, [activeClass]: [...prev[activeClass], userMsg] }));

    // Build history
    const ctx = CLASS_CONTEXT[activeClass] || "";
    const history = historyRef.current[activeClass];
    const newHistory = [...history, { role: "user", content: ctx + userText }];
    historyRef.current[activeClass] = newHistory;

    try {
      const controller = new AbortController();
      abortRef.current = controller;

      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          stream: true,
          system: SYSTEM_PROMPT,
          messages: newHistory,
        }),
      });

      if (!res.ok) throw new Error("API error");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop(); // keep incomplete line

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6).trim();
          if (data === "[DONE]") continue;
          try {
            const json = JSON.parse(data);
            // SSE delta text
            const delta = json?.delta?.text || json?.delta?.value || "";
            if (delta) {
              fullText += delta;
              setStreamingText(fullText);
            }
          } catch { /* skip malformed */ }
        }
      }

      // Finalise: move streamed text into messages
      const finalText = fullText || "សូមអភ័យទោស មានបញ្ហាកើតឡើង។";
      setSessions(prev => ({
        ...prev,
        [activeClass]: [...prev[activeClass], { role: "assistant", content: finalText }]
      }));
      historyRef.current[activeClass] = [...newHistory, { role: "assistant", content: finalText }];

    } catch (err) {
      if (err.name !== "AbortError") {
        setSessions(prev => ({
          ...prev,
          [activeClass]: [...prev[activeClass], { role: "assistant", content: "❌ មានបញ្ហាតភ្ជាប់។ សូមព្យាយាមម្តងទៀត។" }]
        }));
      }
    } finally {
      setStreamingText("");
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const clearChat = () => {
    abortRef.current?.abort();
    setSessions(prev => ({
      ...prev,
      [activeClass]: [{ role: "assistant", content: DEFAULT_MESSAGES[activeClass] }]
    }));
    historyRef.current[activeClass] = [];
    setStreamingText("");
    setLoading(false);
    setShowSuggestions(true);
  };

  return (
    <div style={{
      height: "100vh", display: "flex", flexDirection: "column",
      background: "#0f0f1a", fontFamily: "'Noto Sans Khmer', sans-serif",
      color: "#e2e8f0", overflow: "hidden",
    }}>

      {/* ── Header ── */}
      <div style={{
        padding: "12px 16px 10px",
        borderBottom: "1px solid rgba(255,255,255,0.07)",
        background: "rgba(0,0,0,0.35)", flexShrink: 0,
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            <div style={{
              width: 34, height: 34, borderRadius: "50%",
              background: "linear-gradient(135deg, #7c3aed, #2563eb)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 17, boxShadow: "0 0 14px rgba(124,58,237,0.45)",
            }}>🎓</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14.5, letterSpacing: -0.3 }}>ជំនួយការរៀនភាសា</div>
              <div style={{ fontSize: 10.5, color: "#64748b" }}>English • 한국어 • ខ្មែរ</div>
            </div>
          </div>
          <button onClick={clearChat} style={{
            background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
            color: "#64748b", borderRadius: 8, padding: "4px 10px",
            fontSize: 11, cursor: "pointer", fontFamily: "inherit",
          }}>🗑 ជម្រះ</button>
        </div>

        {/* Class tabs */}
        <div style={{ display: "flex", gap: 5, overflowX: "auto", paddingBottom: 1 }}>
          {CLASSES.map(cls => (
            <button key={cls.id} onClick={() => { setActiveClass(cls.id); }} style={{
              padding: "5px 12px", borderRadius: 20, border: "none",
              fontSize: 11.5, fontWeight: 600, cursor: "pointer",
              fontFamily: "inherit", whiteSpace: "nowrap", transition: "all 0.15s",
              background: activeClass === cls.id ? `${cls.color}22` : "rgba(255,255,255,0.04)",
              color: activeClass === cls.id ? cls.color : "#475569",
              boxShadow: activeClass === cls.id ? `0 0 0 1.5px ${cls.color}55` : "0 0 0 1px rgba(255,255,255,0.06)",
            }}>{cls.label}</button>
          ))}
        </div>
      </div>

      {/* ── Messages ── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "16px 14px", display: "flex", flexDirection: "column", gap: 2 }}>

        {messages.map((msg, idx) => (
          <div key={idx} style={{
            display: "flex",
            flexDirection: msg.role === "user" ? "row-reverse" : "row",
            alignItems: "flex-end", gap: 8, marginBottom: 6,
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: "50%", flexShrink: 0,
              background: msg.role === "user"
                ? "linear-gradient(135deg,#7c3aed,#4f46e5)"
                : `linear-gradient(135deg,${activeClassData.color}88,${activeClassData.color}44)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 12, border: "1.5px solid rgba(255,255,255,0.1)",
            }}>
              {msg.role === "user" ? "👤" : "🎓"}
            </div>
            <div style={{
              maxWidth: "78%",
              padding: msg.role === "user" ? "9px 14px" : "12px 15px",
              borderRadius: msg.role === "user" ? "16px 4px 16px 16px" : "4px 16px 16px 16px",
              background: msg.role === "user"
                ? "linear-gradient(135deg,#7c3aed,#4f46e5)"
                : "rgba(255,255,255,0.055)",
              border: msg.role === "assistant" ? "1px solid rgba(255,255,255,0.08)" : "none",
              boxShadow: msg.role === "user" ? "0 3px 14px rgba(124,58,237,0.25)" : "none",
              fontSize: 13, lineHeight: 1.7,
              color: msg.role === "user" ? "#fff" : "#d1d5db",
            }}>
              {msg.role === "assistant" ? renderMarkdown(msg.content) : msg.content}
            </div>
          </div>
        ))}

        {/* Streaming bubble */}
        {loading && (
          <div style={{ display: "flex", flexDirection: "row", alignItems: "flex-end", gap: 8, marginBottom: 6 }}>
            <div style={{
              width: 28, height: 28, borderRadius: "50%",
              background: `linear-gradient(135deg,${activeClassData.color}88,${activeClassData.color}44)`,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 12, border: "1.5px solid rgba(255,255,255,0.1)", flexShrink: 0,
            }}>🎓</div>
            <div style={{
              maxWidth: "78%",
              padding: "12px 15px",
              borderRadius: "4px 16px 16px 16px",
              background: "rgba(255,255,255,0.055)",
              border: "1px solid rgba(255,255,255,0.08)",
              fontSize: 13, lineHeight: 1.7, color: "#d1d5db",
              minWidth: 48,
            }}>
              {streamingText
                ? <>
                    {renderMarkdown(streamingText)}
                    {/* blinking cursor */}
                    <span style={{
                      display: "inline-block", width: 2, height: 14,
                      background: activeClassData.color,
                      marginLeft: 2, verticalAlign: "middle",
                      animation: "blink 0.8s step-end infinite",
                    }} />
                  </>
                : <div style={{ display: "flex", gap: 5, alignItems: "center", height: 20 }}>
                    {[0, 0.18, 0.36].map((d, i) => (
                      <div key={i} style={{
                        width: 6, height: 6, borderRadius: "50%",
                        background: activeClassData.color, opacity: 0.6,
                        animation: "pulse 1.1s ease-in-out infinite",
                        animationDelay: `${d}s`,
                      }} />
                    ))}
                  </div>
              }
            </div>
          </div>
        )}

        {/* Suggestions */}
        {showSuggestions && messages.length <= 1 && (
          <div style={{ marginTop: 12 }}>
            <div style={{ fontSize: 11, color: "#475569", marginBottom: 7 }}>💡 សាកល្បងសួរ:</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {SUGGESTIONS.map((s, i) => (
                <button key={i} onClick={() => sendMessage(s)} style={{
                  textAlign: "left", padding: "8px 13px",
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: 9, color: "#64748b", fontSize: 12,
                  cursor: "pointer", fontFamily: "inherit", transition: "all 0.13s",
                }}
                  onMouseEnter={e => { e.currentTarget.style.color = "#94a3b8"; e.currentTarget.style.borderColor = "rgba(167,139,250,0.25)"; e.currentTarget.style.background = "rgba(167,139,250,0.06)"; }}
                  onMouseLeave={e => { e.currentTarget.style.color = "#64748b"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
                >→ {s}</button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ── Quick Actions ── */}
      <div style={{
        padding: "6px 14px 4px", display: "flex", gap: 5, overflowX: "auto",
        borderTop: "1px solid rgba(255,255,255,0.05)", flexShrink: 0,
      }}>
        {QUICK_ACTIONS.map(a => (
          <button key={a.label} onClick={() => { setInput(a.text); setTimeout(() => inputRef.current?.focus(), 50); }} style={{
            padding: "4px 11px", borderRadius: 14, whiteSpace: "nowrap",
            background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
            color: "#94a3b8", fontSize: 11, fontWeight: 600,
            cursor: "pointer", fontFamily: "inherit", transition: "all 0.13s",
          }}
            onMouseEnter={e => { e.currentTarget.style.background = "rgba(167,139,250,0.1)"; e.currentTarget.style.color = "#a78bfa"; }}
            onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.04)"; e.currentTarget.style.color = "#94a3b8"; }}
          >{a.icon} {a.label}</button>
        ))}
      </div>

      {/* ── Input ── */}
      <div style={{ padding: "8px 14px 14px", flexShrink: 0 }}>
        <div style={{
          display: "flex", gap: 9, alignItems: "flex-end",
          background: "rgba(255,255,255,0.05)",
          border: `1.5px solid rgba(255,255,255,0.1)`,
          borderRadius: 15, padding: "9px 11px", transition: "border-color 0.2s",
        }}
          onFocusCapture={e => e.currentTarget.style.borderColor = `${activeClassData.color}66`}
          onBlurCapture={e => e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            placeholder={`សួរអំពី${activeClassData.label.slice(2)}... (Enter ផ្ញើ)`}
            rows={1}
            style={{
              flex: 1, background: "transparent", border: "none", outline: "none",
              color: "#e2e8f0", fontSize: 13, fontFamily: "inherit",
              resize: "none", lineHeight: 1.6, maxHeight: 110, overflowY: "auto",
            }}
            onInput={e => {
              e.target.style.height = "auto";
              e.target.style.height = Math.min(e.target.scrollHeight, 110) + "px";
            }}
          />
          <button
            onClick={() => sendMessage()}
            disabled={loading || !input.trim()}
            style={{
              width: 34, height: 34, borderRadius: 10, border: "none", flexShrink: 0,
              background: loading || !input.trim()
                ? "rgba(255,255,255,0.06)"
                : `linear-gradient(135deg,${activeClassData.color},#4f46e5)`,
              color: loading || !input.trim() ? "#374151" : "#fff",
              fontSize: 16, cursor: loading || !input.trim() ? "not-allowed" : "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "all 0.18s",
              boxShadow: !loading && input.trim() ? `0 3px 12px ${activeClassData.color}44` : "none",
            }}
          >↑</button>
        </div>
        <div style={{ textAlign: "center", fontSize: 10, color: "#1e293b", marginTop: 5 }}>
          Shift+Enter = បន្ថែមបន្ទាត់ • Enter = ផ្ញើ
        </div>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Noto+Sans+Khmer:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 3px; height: 3px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(167,139,250,0.2); border-radius: 4px; }
        textarea::placeholder { color: #2d3748; }
        @keyframes pulse {
          0%,100% { transform: scale(0.75); opacity: 0.35; }
          50%      { transform: scale(1.2);  opacity: 1; }
        }
        @keyframes blink {
          0%,100% { opacity: 1; } 50% { opacity: 0; }
        }
      `}</style>
    </div>
  );
}
