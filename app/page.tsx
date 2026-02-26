"use client";

import { useEffect, useMemo, useRef, useState } from "react";

type Msg = {
  role: "assistant" | "user";
  text: string;
};

const theme = {
  bg: "#F3F4F6", // light gray
  card: "#FFFFFF",
  cardTint: "rgba(255,255,255,0.92)",
  border: "rgba(17,24,39,0.18)",
  text: "#111827",
  subtext: "rgba(17,24,39,0.72)",
  muted: "rgba(17,24,39,0.55)",
  assistantBubble: "rgba(255,255,255,0.95)",
  userGradA: "rgba(249,115,22,0.95)", // orange
  userGradB: "rgba(249,115,22,0.75)",
  accent: "#F97316",
};

export default function Home() {
  const [input, setInput] = useState("");
  const [isThinking, setIsThinking] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authed, setAuthed] = useState<boolean>(false);
  const [authSent, setAuthSent] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      text:
        "Hi — I’m HW Pantry.\n\nTell me what you want to buy. HKTVMall-only.\n" +
        "• Paste a HKTVMall link, or\n• Type an item and I’ll suggest matching products (1–5) to confirm.",
    },
  ]);

  const canSend = useMemo(
    () => input.trim().length > 0 && !isThinking && authed,
    [input, isThinking, authed],
  );

  function looksLikeSearch(text: string) {
    return /\b(find|search|links?)\b/i.test(text);
  }

  const scrollRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [msgs, isThinking]);

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch("/api/auth/me", { cache: "no-store" });
        const j = await r.json().catch(() => ({}));
        setAuthed(Boolean(j?.authed));
      } catch {
        setAuthed(false);
      }
    })();
  }, []);

  async function requestMagicLink() {
    const email = authEmail.trim();
    if (!email) return;
    setAuthSent(false);
    try {
      const r = await fetch("/api/auth/request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (r.ok) setAuthSent(true);
      else setAuthSent(true);
    } catch {
      setAuthSent(true);
    }
  }

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      setAuthed(false);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || isThinking) return;

    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");
    setIsThinking(true);

    const isSearch = looksLikeSearch(text);

    // Insert a temporary typing bubble
    const typing: Msg = { role: "assistant", text: isSearch ? "__SEARCHING__" : "__TYPING__" };
    setMsgs((m) => [...m, typing]);

    try {
      const r = await fetch(isSearch ? "/api/search" : "/api/chat", {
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
          "radial-gradient(900px 520px at 18% 12%, rgba(249,115,22,0.10), transparent 60%)," +
          "radial-gradient(900px 520px at 88% 18%, rgba(17,24,39,0.08), transparent 58%)," +
          `linear-gradient(180deg, ${theme.bg} 0%, #FFFFFF 100%)`,
        color: theme.text,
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
              background: "rgba(17,24,39,0.04)",
              border: `1px solid ${theme.border}`,
              display: "grid",
              placeItems: "center",
              overflow: "hidden",
            }}
          >
            <img
              src="/hwtech-logo.png"
              alt="H&W"
              style={{ width: 36, height: 36, objectFit: "contain" }}
            />
          </div>
          <div style={{ lineHeight: 1.1, flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 900 }}>HW Pantry</div>
            <div style={{ fontSize: 13, color: theme.subtext }}>
              HKTVMall-only pantry orders
            </div>
          </div>

          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {authed ? (
              <button
                type="button"
                onClick={logout}
                style={{
                  fontSize: 12,
                  color: "rgba(17,24,39,0.72)",
                  border: `1px solid ${theme.border}`,
                  padding: "7px 10px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.70)",
                  cursor: "pointer",
                }}
              >
                Sign out
              </button>
            ) : null}
          </div>
        </header>

        <section
          style={{
            borderRadius: 20,
            background: theme.cardTint,
            border: `1px solid ${theme.border}`,
            boxShadow: "0 22px 60px rgba(17,24,39,0.10)",
            overflow: "hidden",
          }}
        >
          {authed ? (
            <div
              style={{
                padding: "14px 16px",
                borderBottom: `1px solid ${theme.border}`,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                background:
                  "linear-gradient(180deg, rgba(249,115,22,0.10), rgba(17,24,39,0.03))",
              }}
            >
              <div style={{ fontSize: 13, color: "rgba(17,24,39,0.82)", fontWeight: 800 }}>
                Chat
              </div>

              <a
                href="https://www.hktvmall.com/hktv/en/search_a"
                target="_blank"
                rel="noreferrer"
                style={{
                  fontSize: 12,
                  color: "rgba(17,24,39,0.78)",
                  textDecoration: "none",
                  border: `1px solid ${theme.border}`,
                  padding: "7px 10px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.85)",
                }}
              >
                Open HKTVMall
              </a>
            </div>
          ) : null}

          <div style={{ padding: 16 }}>
            {!authed ? (
              <div
                style={{
                  padding: 18,
                  borderRadius: 16,
                  border: `1px solid ${theme.border}`,
                  background: "rgba(255,255,255,0.92)",
                  boxShadow: "0 18px 40px rgba(17,24,39,0.10)",
                }}
              >
                <div style={{ fontWeight: 900, fontSize: 18, marginBottom: 6 }}>Sign in</div>
                <div style={{ fontSize: 13, color: theme.subtext, marginBottom: 12 }}>
                  Enter your company email. We will send you a one-time sign-in link.
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10 }}>
                  <input
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@mitrade.com"
                    style={{
                      width: "100%",
                      padding: "12px 12px",
                      borderRadius: 12,
                      border: `1px solid ${theme.border}`,
                      background: "rgba(255,255,255,0.98)",
                      color: theme.text,
                      outline: "none",
                      fontSize: 14,
                    }}
                  />
                  <button
                    type="button"
                    onClick={requestMagicLink}
                    style={{
                      padding: "12px 14px",
                      borderRadius: 12,
                      border: `1px solid rgba(249,115,22,0.65)`,
                      background: `linear-gradient(180deg, ${theme.userGradA}, ${theme.userGradB})`,
                      color: "#1F2937",
                      fontWeight: 900,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Send link
                  </button>
                </div>
                {authSent ? (
                  <div style={{ marginTop: 10, fontSize: 12, color: theme.muted }}>
                    If your email is allowed, a sign-in link has been sent. Check your inbox.
                  </div>
                ) : null}
              </div>
            ) : (
              <>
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
                      border: `1px solid ${theme.border}`,
                      background:
                        m.role === "user"
                          ? `linear-gradient(180deg, ${theme.userGradA}, ${theme.userGradB})`
                          : theme.assistantBubble,
                      color: m.role === "user" ? "#1F2937" : theme.text,
                      boxShadow:
                        m.role === "user"
                          ? "0 14px 40px rgba(249,115,22,0.16)"
                          : "0 12px 28px rgba(17,24,39,0.10)",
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
                        <span style={{ fontSize: 13, fontWeight: 700, color: "rgba(17,24,39,0.78)" }}>
                          {m.text === "__SEARCHING__" ? "Searching…" : "Thinking…"}
                        </span>
                      </span>
                    ) : (
                      m.text
                    )}
                  </div>
                </div>
              ))}
            </div>

                <div style={{ marginTop: 12, fontSize: 12, color: theme.subtext }}>
                  Add an item request or paste a HKTVMall product link:
                </div>

                <div
                  style={{
                    marginTop: 8,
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
                    placeholder='e.g. "Coke Zero 24-pack" or paste HKTVMall link…'
                    style={{
                      width: "100%",
                      padding: "14px 14px",
                      borderRadius: 14,
                      border: `1px solid ${theme.border}`,
                      background: "rgba(255,255,255,0.98)",
                      color: theme.text,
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
                      border: canSend
                        ? `1px solid rgba(249,115,22,0.65)`
                        : `1px solid rgba(17,24,39,0.12)`,
                      background: canSend
                        ? `linear-gradient(180deg, ${theme.userGradA}, ${theme.userGradB})`
                        : "rgba(255,255,255,0.70)",
                      color: canSend ? "#1F2937" : theme.muted,
                      fontWeight: 900,
                      cursor: canSend ? "pointer" : "not-allowed",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Send
                  </button>
                </div>

                <div style={{ marginTop: 10, fontSize: 12, color: theme.muted }}>
                  Tip: Orders and items are sourced from HKTVMall only.
                </div>
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
