"use client";

import { useMemo, useState } from "react";

type Msg = {
  role: "assistant" | "user";
  text: string;
};

export default function Home() {
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      text:
        "Hi — I’m HW Pantry.\n\nTell me what you want to buy. HKTVMall-only.\n" +
        "• Paste a HKTVMall link, or\n• Type an item and I’ll suggest matching products (1–5) to confirm.",
    },
  ]);

  const canSend = useMemo(() => input.trim().length > 0, [input]);

  async function send() {
    const text = input.trim();
    if (!text) return;

    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");

    // Proxy to backend (Mac) via Cloudflare Pages Function
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: text }),
      });

      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        const detail = (j && (j.error || j.detail)) ? `\n\n(${j.error || j.detail})` : "";
        setMsgs((m) => [...m, { role: "assistant", text: `Server error.${detail}` }]);
        return;
      }

      const reply = typeof j?.reply === "string" ? j.reply : "OK.";
      setMsgs((m) => [...m, { role: "assistant", text: reply }]);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      setMsgs((m) => [...m, { role: "assistant", text: `Network error. (${msg})` }]);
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
                    {m.text}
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
