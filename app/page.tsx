"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";

type ThemePref = "system" | "light" | "dark";
type Msg = { role: "assistant" | "user"; text: string };

const THEME_KEY = "hwpantry.theme";

function getSystemTheme(): "light" | "dark" {
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function Home() {
  const [pref, setPref] = useState<ThemePref>("system");

  useEffect(() => {
    try {
      const saved = (localStorage.getItem(THEME_KEY) as ThemePref) || "system";
      setPref(saved);
    } catch {}
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_KEY, pref);
    } catch {}

    const theme = pref === "system" ? getSystemTheme() : pref;
    document.documentElement.dataset.theme = theme;

    if (pref === "system") {
      const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
      const onChange = () => (document.documentElement.dataset.theme = getSystemTheme());
      mql?.addEventListener?.("change", onChange);
      return () => mql?.removeEventListener?.("change", onChange);
    }
  }, [pref]);

  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      text:
        "Hi — I’m HW Pantry.\n\nTell me what you want to buy (HKTVMall-only).\n" +
        "• Paste a HKTVMall link, or\n• Type an item and I’ll suggest matches (1–5) to confirm.",
    },
  ]);

  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [keyboardOffset, setKeyboardOffset] = useState(0);

  const canSend = useMemo(() => input.trim().length > 0, [input]);

  function scrollToBottom(behavior: ScrollBehavior = "smooth") {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }

  useEffect(() => {
    scrollToBottom("auto");
  }, []);

  useEffect(() => {
    scrollToBottom("smooth");
  }, [msgs.length]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    const onResize = () => {
      const offset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      setKeyboardOffset(offset);
      requestAnimationFrame(() => scrollToBottom("auto"));
    };

    vv.addEventListener("resize", onResize);
    vv.addEventListener("scroll", onResize);
    onResize();

    return () => {
      vv.removeEventListener("resize", onResize);
      vv.removeEventListener("scroll", onResize);
    };
  }, []);

  function send() {
    const text = input.trim();
    if (!text) return;

    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");

    setTimeout(() => {
      const lower = text.toLowerCase();

      if (lower.includes("http") && lower.includes("hktvmall.com")) {
        setMsgs((m) => [
          ...m,
          {
            role: "assistant",
            text: "Got the HKTVMall link.\n\nNext step: I’ll verify availability and ask you for quantity.",
          },
        ]);
        return;
      }

      setMsgs((m) => [
        ...m,
        {
          role: "assistant",
          text:
            "To keep this HKTVMall-only, I need to match that to a specific HKTVMall product.\n\n" +
            "Reply with:\n1) a HKTVMall product link, or\n2) ask me to search and I’ll give 5 options.",
        },
      ]);
    }, 200);
  }

  return (
    <main
      style={{
        height: "100dvh",
        padding: 12,
        paddingBottom: `calc(12px + env(safe-area-inset-bottom))`,
        display: "flex",
        justifyContent: "center",
        overflow: "hidden",
        background:
          "radial-gradient(900px 520px at 18% 12%, rgba(34,227,135,0.22), transparent 60%)," +
          "radial-gradient(900px 520px at 88% 18%, rgba(46,150,219,0.20), transparent 58%)," +
          "linear-gradient(180deg, var(--bg0) 0%, var(--bg1) 100%)",
      }}
    >
      <div style={{ width: "100%", maxWidth: 980, display: "flex", flexDirection: "column" }}>
        <header style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 6px" }}>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 14,
              background: "var(--card)",
              border: `1px solid var(--border)`,
              display: "grid",
              placeItems: "center",
              overflow: "hidden",
              flex: "0 0 auto",
            }}
          >
            <Image src="/hwtech-logo.png" alt="H&W" width={34} height={34} />
          </div>

          <div style={{ lineHeight: 1.1, flex: 1 }}>
            <div style={{ fontSize: 16, fontWeight: 900 }}>HW Pantry</div>
            <div style={{ fontSize: 12, color: "var(--muted)" }}>HKTVMall-only pantry orders</div>
          </div>

          <select
            value={pref}
            onChange={(e) => setPref(e.target.value as ThemePref)}
            style={{
              background: "var(--card)",
              border: `1px solid var(--border)`,
              color: "var(--text)",
              padding: "8px 10px",
              borderRadius: 12,
              fontSize: 14,
            }}
          >
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </header>

        <section
          style={{
            flex: 1,
            borderRadius: 18,
            background: "var(--card)",
            border: `1px solid var(--border)`,
            boxShadow: "0 26px 70px rgba(0,0,0,0.35)",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            ref={scrollerRef}
            style={{
              flex: 1,
              overflowY: "auto",
              WebkitOverflowScrolling: "touch",
              padding: 14,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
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
                      maxWidth: "86%",
                      whiteSpace: "pre-wrap",
                      padding: "10px 12px",
                      borderRadius: 14,
                      border: `1px solid var(--border)`,
                      background:
                        m.role === "user"
                          ? `linear-gradient(180deg, var(--bubble-user-top), var(--bubble-user-bot))`
                          : "var(--bubble-assistant)",
                      color: m.role === "user" ? "#04110B" : "var(--text)",
                    }}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{
              borderTop: `1px solid var(--border)`,
              padding: 12,
              paddingBottom: `calc(12px + env(safe-area-inset-bottom))`,
              transform: `translateY(-${keyboardOffset}px)`,
              transition: "transform 120ms ease-out",
            }}
          >
            <div
              style={{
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
                placeholder='Type an item or paste HKTVMall link…'
                style={{
                  width: "100%",
                  padding: "14px 14px",
                  borderRadius: 14,
                  border: `1px solid var(--border)`,
                  background: "rgba(5,8,20,0.18)",
                  color: "var(--text)",
                  outline: "none",
                  fontSize: 16,
                }}
              />

              <button
                type="button"
                disabled={!canSend}
                onClick={send}
                style={{
                  padding: "14px 16px",
                  borderRadius: 14,
                  border: `1px solid rgba(34,227,135,0.40)`,
                  background: canSend
                    ? `linear-gradient(180deg, var(--bubble-user-top), var(--bubble-user-bot))`
                    : "rgba(255,255,255,0.08)",
                  color: canSend ? "#04110B" : "var(--muted)",
                  fontWeight: 900,
                  cursor: canSend ? "pointer" : "not-allowed",
                  whiteSpace: "nowrap",
                }}
              >
                Send
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
