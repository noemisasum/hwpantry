"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Msg = {
  role: "assistant" | "user";
  text: string;
};

function renderWithLinks(text: string) {
  // Basic URL linkifier (http/https). Keeps everything else as plain text.
  const re = /(https?:\/\/[^\s)\]]+)/g;
  const parts = text.split(re);
  return parts.map((part, i) => {
    if (re.test(part)) {
      return (
        <a
          key={i}
          href={part}
          target="_blank"
          rel="noreferrer"
          style={{ color: "rgba(34,227,135,0.95)", textDecoration: "underline" }}
        >
          {part}
        </a>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export default function Home() {
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      text:
        "Hi — I’m HW Pantry.\n\nTell me what you want to buy. HKTVMall-only.\n" +
        "• Paste a HKTVMall link, or\n• Type an item and I’ll suggest matching products (1–5) to confirm.",
    },
  ]);

  const canSend = useMemo(() => input.trim().length > 0 && !isThinking, [input, isThinking]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [msgs, isThinking]);

  async function send() {
    const text = input.trim();
    if (!text || isThinking) return;

    // Heuristic: if user asks to find links / search, use the slower /search path.
    const looksLikeSearch = /\b(find|search|links?)\b/i.test(text);
    const apiPath = looksLikeSearch ? "/api/search" : "/api/chat";

    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");
    setIsThinking(true);

    // Insert a temporary typing bubble (different label for search)
    const typing: Msg = { role: "assistant", text: looksLikeSearch ? "__SEARCHING__" : "__TYPING__" };
    setMsgs((m) => [...m, typing]);

    try {
      const r = await fetch(apiPath, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const detail = j && (j.error || j.detail) ? `\n\n(${j.error || j.detail})` : "";
        setMsgs((m) => {
          const mm = [...m];
          if (
            mm.length &&
            (mm[mm.length - 1].text === "__TYPING__" || mm[mm.length - 1].text === "__SEARCHING__")
          )
            mm.pop();
          mm.push({ role: "assistant", text: `Server error.${detail}` });
          return mm;
        });
        return;
      }

      const reply = typeof j?.reply === "string" ? j.reply : "OK.";
      setMsgs((m) => {
        const mm = [...m];
        if (
          mm.length &&
          (mm[mm.length - 1].text === "__TYPING__" || mm[mm.length - 1].text === "__SEARCHING__")
        )
          mm.pop();
        mm.push({ role: "assistant", text: reply });
        return mm;
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setMsgs((m) => {
        const mm = [...m];
        if (
          mm.length &&
          (mm[mm.length - 1].text === "__TYPING__" || mm[mm.length - 1].text === "__SEARCHING__")
        )
          mm.pop();
        mm.push({ role: "assistant", text: `Network error. (${msg})` });
        return mm;
      });
    } finally {
      setIsThinking(false);
    }
  }
  return(
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(900px 520px at 18% 12%, rgba(34,227,135,0.22), transparent 60%)," +
          "radial-gradient(900px 520px at 88% 18%, rgba(46,150,219,0.20), transparent 58%)," +
          "linear-gradient(180deg, #050814 0%, #070A18 45%, #060714 100%)",
        color: "#EAF1FF",
        display: "flex",
        justifyContent: "center",
        padding: 24,
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
      }}
    >
      <div style={{ width: "100%", maxWidth: 980, marginTop: 28 }}>
        <header style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 14 }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 14,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.10)",
              display: "grid",
              placeItems: "center",
              fontWeight: 900,
              letterSpacing: 0.5,
            }}
          >
            HW
          </div>
          <div style={{ lineHeight: 1.1 }}>
            <div style={{ fontSize: 18, fontWeight: 900 }}>HW Pantry</div>
            <div style={{ fontSize: 13, color: "rgba(234,241,255,0.70)" }}>
              HKTVMall-only pantry orders · Monthly cutoff by HK working days
            </div>
          </div>
        </header>

        <section
          style={{
            borderRadius: 20,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.10)",
            boxShadow: "0 26px 70px rgba(0,0,0,0.55)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "14px 16px",
              borderBottom: "1px solid rgba(255,255,255,0.10)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              background:
                "linear-gradient(180deg, rgba(34,227,135,0.10), rgba(46,150,219,0.04))",
            }}
          >
            <div style={{ fontSize: 13, color: "rgba(234,241,255,0.80)" }}>
              Chat
              <span style={{ marginLeft: 10, color: "rgba(234,241,255,0.55)" }}>
                (MVP — search + Sheets coming next)
              </span>
            </div>

            <a
              href="https://www.hktvmall.com/hktv/en/search_a"
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: 12,
                color: "rgba(234,241,255,0.75)",
                textDecoration: "none",
                border: "1px solid rgba(255,255,255,0.12)",
                padding: "7px 10px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.04)",
              }}
            >
              Open HKTVMall
            </a>
          </div>

          <div style={{ padding: 16 }}>
            <div
              ref={scrollRef}
              className="hp-scroll"
              style={{
                height: "55vh",
                minHeight: 380,
                overflow: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 10,
                paddingRight: 6,
              }}
            >
              {msgs.map((m, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    justifyContent: m.role === "user" ? "flex-end" : "flex-start",
                  }}
                >
                  <div
                    style={{
                      maxWidth: "78%",
                      whiteSpace: "pre-wrap",
                      padding: "10px 12px",
                      borderRadius: 14,
                      border: "1px solid rgba(255,255,255,0.12)",
                      background:m.role === "user"
                          ? "linear-gradient(180deg, rgba(34,227,135,0.95), rgba(34,227,135,0.70))"
                          : "rgba(5,8,20,0.65)",
                      color: m.role === "user" ? "#04110B" : "#EAF1FF",
                      boxShadow:
                        m.role === "user"
                          ? "0 14px 40px rgba(34,227,135,0.18)"
                          : "0 18px 40px rgba(0,0,0,0.30)",
                    }}
                  >
                    {m.text === "__TYPING__" || m.text === "__SEARCHING__" ? (
                      <span
                        style={{ display: "inline-flex", alignItems: "center", gap: 10 }}
                        aria-label={m.text === "__SEARCHING__" ? "Searching" : "Thinking"}
                      >
                        <span className="hp-typing">
                          <span />
                          <span />
                          <span />
                        </span>
                        <span style={{ fontSize: 13, color: "rgba(234,241,255,0.70)" }}>
                          {m.text === "__SEARCHING__" ? "Searching…" : "Thinking…"}
                        </span>
                      </span>
                    ) : (
                      renderWithLinks(m.text)
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                marginTop: 12,
                display: "grid",
                gridTemplateColumns: "1fr auto",
                gap: 10,
                alignItems: "center",
              }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") send();
                }}
                placeholder='Type an item (e.g. "gummy bears") or paste HKTVMall link…'
                style={{
                  width: "100%",
                  padding: "14px 14px",
                  borderRadius: 14,
                  border: "1px solid rgba(255,255,255,0.14)",
                  background: "rgba(5,8,20,0.65)",
                  color: "#EAF1FF",
                  outline: "none",
                  fontSize: 14,
                }}
              />

              <button
                type="button"
                disabled={!canSend}
                onClick={send}
                style={{
                  padding: "14px 16px",
                  borderRadius: 14,
                  border: "1px solid rgba(34,227,135,0.40)",
                  background: canSend
                    ? "linear-gradient(180deg, rgba(34,227,135,0.95), rgba(34,227,135,0.70))"
                    : "rgba(255,255,255,0.06)",
                  color: canSend ? "#04110B" : "rgba(234,241,255,0.55)",
                  fontWeight: 900,
                  cursor: canSend ? "pointer" : "not-allowed",
                  whiteSpace: "nowrap",
                }}
              >
                Send
              </button>
            </div>

            <div style={{ marginTop: 10, fontSize: 12, color: "rgba(234,241,255,0.55)" }}>
              Tip: the bot will eventually require a HKTVMall product match before it records an order.
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
