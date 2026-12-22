"use client";

import { orderCycle } from "./lib/order-cycle";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Msg = {
  role: "assistant" | "user";
  text: string;
};

function renderRichText(text: string) {
  // Minimal renderer:
  // - linkify http(s) URLs
  // - support markdown bold: **text**
  const urlRe = /(https?:\/\/[^\s)\]]+)/g;
  const boldRe = /\*\*([^*]+)\*\*/g;

  const urlParts = text.split(urlRe);
  return urlParts.map((part, i) => {
    if (urlRe.test(part)) {
      return (
        <a
          key={`u-${i}`}
          href={part}
          target="_blank"
          rel="noreferrer"
          style={{
            color: "#0F766E",
            textDecoration: "underline",
            fontWeight: 700,
            overflowWrap: "anywhere",
            wordBreak: "break-word",
          }}
        >
          {part}
        </a>
      );
    }

    // Render bold segments within non-URL text.
    const segs: Array<string> = part.split(boldRe);
    // split() with capture group keeps captured text as odd indices
    return (
      <span key={`t-${i}`}>
        {segs.map((s, j) =>
          j % 2 === 1 ? (
            <strong key={`${i}-${j}`}>{s}</strong>
          ) : (
            <span key={`${i}-${j}`}>{s}</span>
          ),
        )}
      </span>
    );
  });
}

function getHKTDateParts(d: Date) {
  // HKT is UTC+8 (no DST)
  const ms = d.getTime() + 8 * 60 * 60 * 1000;
  const x = new Date(ms);
  return { y: x.getUTCFullYear(), m: x.getUTCMonth() + 1, day: x.getUTCDate() };
}

function nextUpcomingFirstWednesdayHKT(now = new Date()) {
  const nowHKT = getHKTDateParts(now);

  let y = nowHKT.y;
  let m = nowHKT.m;

  function firstWedDay(year: number, month1to12: number) {
    const weekday = new Date(Date.UTC(year, month1to12 - 1, 1)).getUTCDay();
    // Wed = 3 (Sun=0)
    return 1 + ((3 - weekday + 7) % 7);
  }

  let d1 = firstWedDay(y, m);
  // If we've already passed it (HKT), move to next month.
  if (nowHKT.day > d1) {
    m += 1;
    if (m === 13) {
      m = 1;
      y += 1;
    }
    d1 = firstWedDay(y, m);
  }

  // Construct a Date for display (UTC midnight corresponds to HKT morning; day label is stable).
  const dt = new Date(Date.UTC(y, m - 1, d1));
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Hong_Kong",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  return fmt.format(dt);
}

function monthlyCutoffText(now = new Date()) {
  const cycle = orderCycle(now);
  const { y, m } = getHKTDateParts(now);
  if (y === 2026 && m === 12 && cycle.month === "2027-01") {
    return "December closed · Requests from 22 Dec count toward January 2027 (one-off)";
  }
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Hong_Kong",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const dt = new Date(cycle.end - 1);
  return `${fmt.format(dt)}, 23:59 (HKT)`;
}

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
  const [isRecording, setIsRecording] = useState(false);
  const [authEmail, setAuthEmail] = useState("");
  const [authed, setAuthed] = useState<boolean>(false);
  const [signedInAs, setSignedInAs] = useState<string>("");
  const [authSent, setAuthSent] = useState(false);
  const [pendingHktvUrl, setPendingHktvUrl] = useState<string>("");
  const [uiAlert, setUiAlert] = useState<string>("");
  const [lastSuggestions, setLastSuggestions] = useState<{ A?: string; B?: string; C?: string }>({});
  type OrderRow = {
    request_id?: string;
    created_at?: string;
    requester?: string;
    channel?: string;
    free_text?: string;
    category?: string;
    suggested_links?: string;
    hktvmall_url?: string;
    product_name?: string;
    variant?: string;
    pack_size?: string;
    quantity?: string;
    status?: string;
    notes?: string;
    updated_at?: string;
    cancel_reason?: string;
    cancelled_at?: string;
  };

  const [ordersOpen, setOrdersOpen] = useState(false);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersErr, setOrdersErr] = useState<string>("");

  const ordersRequest = useRef<AbortController | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  const loadOrders = useCallback(async () => {
    // A ref, unlike captured React state, prevents overlapping polls/clicks.
    if (ordersRequest.current) return false;
    const controller = new AbortController();
    ordersRequest.current = controller;
    const timer = setTimeout(() => controller.abort(new DOMException("Request timed out", "TimeoutError")), 20_000);
    setOrdersLoading(true);
    setOrdersErr("");
    try {
      const r = await fetch("/api/orders?limit=200", { cache: "no-store", signal: controller.signal });
      const j = await r.json();
      if (r.status === 401) throw new Error("Your session has expired. Please sign out and sign in again.");
      if (!r.ok) throw new Error(j?.error || "Requests are unavailable. Please retry.");
      if (!Array.isArray(j?.orders)) throw new Error("Invalid requests response. Please retry.");
      if (controller.signal.aborted) return false;
      setOrders(j.orders);
      return true;
    } catch (e: unknown) {
      if (controller.signal.aborted && controller.signal.reason?.name !== "TimeoutError") return false;
      setOrdersErr(controller.signal.reason?.name === "TimeoutError"
        ? "Loading requests timed out. Please try Refresh again."
        : e instanceof Error ? e.message : "Could not load requests. Please retry.");
      // Keep the last successful list visible if a background refresh fails.
      return false;
    } finally {
      clearTimeout(timer);
      if (ordersRequest.current === controller) {
        ordersRequest.current = null;
        setOrdersLoading(false);
      }
    }
  }, []);

  async function cancelOrder(request_id: string) {
    if (!request_id) return;
    try {
      const r = await fetch("/api/orders/cancel", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ request_id }),
      });
      if (!r.ok) {
        const j = await r.json().catch(() => ({}));
        setUiAlert(j?.error || "Cancel failed");
        setTimeout(() => setUiAlert(""), 7000);
        return;
      }
      await loadOrders();
    } catch {
      setUiAlert("Cancel failed (network error)");
      setTimeout(() => setUiAlert(""), 7000);
    }
  }

  useEffect(() => {
    if (!ordersOpen || !authed) return;
    let closed = false;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = async () => {
      const ok = await loadOrders();
      // Poll only after completion, and leave failures visible for manual retry.
      if (!closed && ok) timer = setTimeout(refresh, 30_000);
    };
    void refresh();
    return () => {
      closed = true;
      clearTimeout(timer);
      ordersRequest.current?.abort();
      ordersRequest.current = null;
    };
  }, [ordersOpen, authed, loadOrders]);

  function parseHktTimestamp(s: string) {
    // created_at may come back as:
    // - "YYYY-MM-DD HH:MM:SS" (HKT)
    // - an Excel/Google Sheets serial date number (days since 1899-12-30)
    const raw = (s || "").trim();
    if (!raw) return NaN;

    // Handle numeric serial dates (e.g. 46087.71787)
    // Excel/Sheets day 0 == 1899-12-30.
    if (/^\d+(?:\.\d+)?$/.test(raw)) {
      const days = Number(raw);
      if (!Number.isFinite(days)) return NaN;
      const epochMs = Date.UTC(1899, 11, 30, 0, 0, 0);
      return epochMs + days * 24 * 60 * 60 * 1000;
    }

    // Handle timestamp strings (assume HKT when no tz provided)
    const iso = raw.includes("T") ? raw : raw.replace(" ", "T");
    const withTz = /[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}+08:00`;
    return Date.parse(withTz);
  }

  const cycleOrders = useMemo(() => {
    const cycle = orderCycle();
    return (orders || []).filter((o) => {
      const ms = parseHktTimestamp(String(o?.created_at || ""));
      if (!Number.isFinite(ms)) return false;
      return ms >= cycle.start && ms < cycle.end;
    });
  }, [orders]);

  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: "assistant",
      text:
        "Hi, I’m Hugo Weaving AI.\n\nTell me what you’d like to stock up in the pantry by pasting a HKTVMall link — or I’ll be happy to provide suggestions!\n\nNo bots were harmed in the process.",
    },
  ]);

  const canSend = useMemo(
    () => input.trim().length > 0 && !isThinking && !isRecording && authed,
    [input, isThinking, isRecording, authed],
  );

  function looksLikeSearch(text: string) {
    // “Search mode” means: the user is asking us to propose products / find links.
    // We route this to /api/search which has a longer upstream timeout.
    return /\b(find|search|look\s*up|links?|suggest|suggestions?|recommend|recommendations?|options?|propose|shortlist)\b/i.test(
      text,
    );
  }

  function extractFirstUrl(text: string) {
    const m = text.match(/https?:\/\/\S+/i);
    if (!m) return "";
    // Trim trailing punctuation
    return m[0].replace(/[)\].,;!?]+$/, "");
  }

  function extractQuantity(text: string) {
    // Prefer explicit qty patterns: qty 2, Ax2, x2, 2 packs
    const m1 = text.match(/\b(?:qty|quantity)\s*[:=]?\s*(\d{1,3})\b/i);
    if (m1) return parseInt(m1[1], 10);

    // Handle choice-button style inputs like: "Go with Ax2" / "A x 2" / "Bx3"
    const mChoiceSpaced = text.match(/\b[ABC]\s*x\s*(\d{1,3})\b/i);
    if (mChoiceSpaced) return parseInt(mChoiceSpaced[1], 10);
    const mChoiceTight = text.match(/\b([ABC])x(\d{1,3})\b/i);
    if (mChoiceTight) return parseInt(mChoiceTight[2], 10);

    const m2 = text.match(/\bx\s*(\d{1,3})\b/i);
    if (m2) return parseInt(m2[1], 10);
    const m3 = text.match(/\b(\d{1,3})\s*(?:packs?|cases?)\b/i);
    if (m3) return parseInt(m3[1], 10);
    // No implicit numeric fallback; URLs/product codes often contain numbers.
    return 0;
  }

  function extractChoiceLetter(text: string) {
    // Accept: A / B / C, #A, option A, go with C
    const m = text.match(/\b(?:#?\s*(?:option\s*)?)\s*([ABC])\b/i);
    return m ? m[1].toUpperCase() : "";
  }

  function extractTop3HktvUrls(text: string) {
    const urls = (text.match(/https?:\/\/\S+/gi) || [])
      .map((u) => u.replace(/[)\].,;!?]+$/, ""))
      .filter((u) => u.includes("hktvmall.com"));
    const uniq: string[] = [];
    for (const u of urls) {
      if (!uniq.includes(u)) uniq.push(u);
      if (uniq.length >= 3) break;
    }
    return uniq;
  }

  async function maybeAppendOrder({ text, urlHint }: { text: string; urlHint?: string }) {
    const choice = extractChoiceLetter(text) as keyof typeof lastSuggestions | "";
    const chosenFromSuggestions = choice ? (lastSuggestions[choice] || "") : "";

    const url = (urlHint || "").trim() || chosenFromSuggestions || extractFirstUrl(text);
    let qty = extractQuantity(text);

    const isHktv = url.includes("hktvmall.com");
    if (url && isHktv) setPendingHktvUrl(url);

    const finalUrl = isHktv ? url : pendingHktvUrl;
    const finalIsHktv = finalUrl.includes("hktvmall.com");

    if (!finalUrl || !finalIsHktv) return null;

    // Default quantity = 1 when a HKTVMall link is present but no quantity is specified.
    if (!qty || qty <= 0) qty = 1;

    // Safety cap: avoid accidental huge quantities.
    if (qty > 20) return null;

    // Append confirmed order (reliable): retry once + idempotency.
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 20_000);
    setIsRecording(true);

    const month = orderCycle().month; // Effective month, including one-off cutoffs
    const idemKey = `${signedInAs || ""}|${finalUrl}|${qty}|${month}`;

    try {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const r = await fetch("/api/order", {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "idempotency-key": idemKey,
            },
            body: JSON.stringify({
              hktvmall_url: finalUrl,
              quantity: qty,
              requester: signedInAs || "",
              channel: "web",
            }),
            signal: ctrl.signal,
          });

          const j = await r.json().catch(() => ({}));
          if (r.ok && j?.request_id) {
            // reset pending url after successful capture
            setPendingHktvUrl("");
            return String(j.request_id);
          }
        } catch {
          // fallthrough to retry
        }

        // retry once after a short delay
        if (attempt === 0) await new Promise((res) => setTimeout(res, 650));
      }
    } finally {
      clearTimeout(t);
      setIsRecording(false);
    }

    return null;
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
        setSignedInAs(typeof j?.email === "string" ? j.email : "");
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
    if (signingOut) return;
    setSigningOut(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", signal: controller.signal });
      if (!response.ok) throw new Error("Sign out failed. Please try again.");
      ordersRequest.current?.abort();
      setOrdersOpen(false);
      setOrders([]);
      setOrdersErr("");
      setSignedInAs("");
      setUiAlert("");
      setAuthed(false);
    } catch {
      setUiAlert("Could not sign out. Check your connection and try again.");
    } finally {
      clearTimeout(timer);
      setSigningOut(false);
    }
  }

  async function send() {
    const text = input.trim();
    if (!text || isThinking) return;

    setMsgs((m) => [...m, { role: "user", text }]);
    setInput("");
    setIsThinking(true);

    // If the user is providing a HKTVMall link and quantity, capture it implicitly.
    // (Append-only; best-effort; no UI interruption if it fails.)
    // Try to record first, so the user gets immediate feedback.
    // Show a temporary recording bubble only if the message includes enough info.
    const maybeUrl = extractFirstUrl(text);
    const maybeQty = extractQuantity(text);
    const maybeChoice = extractChoiceLetter(text);
    // Record bubble should show even if qty is omitted (we default qty=1),
    // and for suggestion-choice flows (A/B/C) where the URL is resolved from pending suggestions.
    const shouldRecordNow =
      (maybeUrl.includes("hktvmall.com")) ||
      (!maybeUrl && pendingHktvUrl && (maybeQty > 0 || Boolean(maybeChoice)));

    if (shouldRecordNow) {
      setMsgs((m) => [...m, { role: "assistant", text: "__RECORDING__" }]);
    }

    const capturedId = await maybeAppendOrder({ text });
    if (shouldRecordNow) {
      setMsgs((m) => {
        const mm = [...m];
        if (mm.length && mm[mm.length - 1].text === "__RECORDING__") mm.pop();
        return mm;
      });
    }

    if (capturedId) {
      setMsgs((m) => [...m, { role: "assistant", text: `Recorded request: ${capturedId}` }]);
    }

    const isGreetingOnly = /^\s*(hi|hello|hey)(\b|\s*[!.?])\s*$/i.test(text);
    const isSearch =
      !isGreetingOnly &&
      (looksLikeSearch(text) ||
        // Default to search if the user is describing an item (no URL) and we're not in the middle of a choose+qty flow.
        (!extractFirstUrl(text) &&
          !extractChoiceLetter(text) &&
          !(extractQuantity(text) > 0 && pendingHktvUrl)));

    // If the user replies with just a choice/quantity (e.g. “A” then later “2 please”),
    // include the resolved HKTVMall URL in the API message so the assistant doesn’t ask for it again.
    const choice = extractChoiceLetter(text) as keyof typeof lastSuggestions | "";
    const choiceUrl = choice ? (lastSuggestions[choice] || "") : "";
    const urlInText = extractFirstUrl(text);
    const qtyInText = extractQuantity(text);

    let apiMessage = text;
    const resolvedUrl = urlInText || choiceUrl || (qtyInText > 0 ? pendingHktvUrl : "");
    if (!urlInText && resolvedUrl && resolvedUrl.includes("hktvmall.com")) {
      apiMessage = `${text}\n\nHKTVMall link: ${resolvedUrl}`;
    }

    // Insert a temporary typing bubble
    const typing: Msg = { role: "assistant", text: isSearch ? "__SEARCHING__" : "__TYPING__" };
    setMsgs((m) => [...m, typing]);

    try {
      const r = await fetch(isSearch ? "/api/search" : "/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: apiMessage, requester: signedInAs || "" }),
      });

      const j = await r.json().catch(() => ({}));
      if (!r.ok) {
        // Production UX: show a UI banner instead of polluting the chat with internal/server errors.
        setMsgs((m) => {
          const mm = [...m];
          if (
            mm.length &&
            (mm[mm.length - 1].text === "__TYPING__" || mm[mm.length - 1].text === "__SEARCHING__")
          )
            mm.pop();
          return mm;
        });
        setUiAlert("Can't reach the assistant right now. Please try again (or paste an HKTVMall link + quantity to record immediately)." );
        setTimeout(() => setUiAlert(""), 9000);
        return;
      }

      const reply = typeof j?.reply === "string" ? j.reply : "OK.";

      // Capture the latest A/B/C suggestions if present (first 3 HKTVMall URLs).
      const top3 = extractTop3HktvUrls(reply);
      if (top3.length) {
        setLastSuggestions({ A: top3[0], B: top3[1], C: top3[2] });
      }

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
      setMsgs((m) => {
        const mm = [...m];
        if (
          mm.length &&
          (mm[mm.length - 1].text === "__TYPING__" || mm[mm.length - 1].text === "__SEARCHING__")
        )
          mm.pop();
        return mm;
      });
      setUiAlert("Network error. Please retry.");
      setTimeout(() => setUiAlert(""), 9000);
    } finally {
      setIsThinking(false);
    }
  }
  return (
    <main
      style={{
        minHeight: "100svh",
        background:
          "radial-gradient(900px 520px at 18% 12%, rgba(249,115,22,0.10), transparent 60%)," +
          "radial-gradient(900px 520px at 88% 18%, rgba(17,24,39,0.08), transparent 58%)," +
          `linear-gradient(180deg, ${theme.bg} 0%, #FFFFFF 100%)`,
        color: theme.text,
        display: "flex",
        justifyContent: "center",
        padding: "clamp(12px, 3vw, 24px)",
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
      }}
    >
      <div style={{ width: "100%", maxWidth: 980, marginTop: "clamp(8px, 3vh, 28px)" }}>
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 18,
            marginBottom: 14,
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 26 }}>
            <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: 0.2 }}>
              H&W Pantry Requests
            </div>
            <div style={{ fontSize: 13, color: theme.subtext, lineHeight: 1.25 }}>
              Next Order Date: {nextUpcomingFirstWednesdayHKT()} · Request Cutoff: {monthlyCutoffText()}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>
            <div
              style={{
                width: 220,
                height: 88,
                display: "grid",
                placeItems: "center",
                overflow: "hidden",
              }}
            >
              <img
                src="/hwtech-logo.png"
                alt="H&W"
                style={{ width: 220, height: 88, objectFit: "contain" }}
              />
            </div>

            {authed ? (
              <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", gap: 10 }}>
                {signedInAs ? (
                  <div style={{ fontSize: 12, color: theme.muted, whiteSpace: "nowrap" }}>
                    Signed in as{" "}
                    <span style={{ fontWeight: 800, color: "rgba(17,24,39,0.78)" }}>{signedInAs}</span>
                  </div>
                ) : null}

                {/* View Requests button moved to the Pantry Requests bar */}
                <button
                  type="button"
                  onClick={logout}
                  disabled={signingOut}
                  style={{
                    flexShrink: 0,
                    whiteSpace: "nowrap",
                    minWidth: 88,
                    minHeight: 40,
                    fontSize: 12,
                    color: "rgba(17,24,39,0.72)",
                    border: `1px solid ${theme.border}`,
                    padding: "7px 10px",
                    borderRadius: 999,
                    background: "rgba(255,255,255,0.70)",
                    cursor: "pointer",
                  }}
                >
                  {signingOut ? "Signing out…" : "Sign out"}
                </button>
              </div>
            ) : null}
          </div>
        </header>

        {ordersOpen ? (
          <div
            role="dialog"
            aria-modal="true"
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(17,24,39,0.35)",
              display: "grid",
              placeItems: "center",
              padding: 16,
              zIndex: 50,
            }}
            onClick={() => { ordersRequest.current?.abort(); setOrdersOpen(false); }}
          >
            <div
              style={{
                width: "min(980px, 96vw)",
                maxHeight: "80vh",
                overflow: "hidden",
                borderRadius: 18,
                border: `1px solid ${theme.border}`,
                background: "rgba(255,255,255,0.98)",
                boxShadow: "0 22px 60px rgba(17,24,39,0.18)",
                display: "flex",
                flexDirection: "column",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "14px 16px",
                  borderBottom: `1px solid ${theme.border}`,
                  position: "sticky",
                  top: 0,
                  background: "rgba(255,255,255,0.98)",
                  zIndex: 1,
                }}
              >
                <div style={{ fontWeight: 900 }}>Requests</div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <button
                    type="button"
                    onClick={() => void loadOrders()}
                    disabled={ordersLoading}
                    style={{
                      fontSize: 12,
                      border: `1px solid ${theme.border}`,
                      padding: "7px 10px",
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.80)",
                      cursor: "pointer",
                    }}
                  >
                    Refresh
                  </button>
                  <button
                    type="button"
                    onClick={() => { ordersRequest.current?.abort(); setOrdersOpen(false); }}
                    style={{
                      fontSize: 12,
                      border: `1px solid ${theme.border}`,
                      padding: "7px 10px",
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.80)",
                      cursor: "pointer",
                    }}
                  >
                    Close
                  </button>
                </div>
              </div>

              <div style={{ padding: 16, position: "relative", overflow: "auto", overflowX: "hidden" }}>
                {ordersErr ? (
                  <div style={{ color: "rgba(185,28,28,0.85)", fontSize: 13, marginBottom: 10 }}>
                    {ordersErr}
                  </div>
                ) : null}

                {!ordersLoading && !ordersErr && !cycleOrders.length ? (
                  <div style={{ fontSize: 13, color: theme.subtext }}>No orders found for the current order cycle.</div>
                ) : null}

                {ordersLoading ? (
                  <div
                    style={{
                      position: "relative",
                      padding: "16px 0",
                      background: "rgba(255,255,255,0.72)",
                      borderRadius: 12,
                      display: "grid",
                      placeItems: "center",
                      pointerEvents: "none",
                    }}
                    aria-label="Loading orders"
                  >
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                      <span className="hp-typing" aria-hidden>
                        <span />
                        <span />
                        <span />
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 800, color: "rgba(17,24,39,0.72)" }}>
                        Refreshing…
                      </span>
                    </div>
                  </div>
                ) : null}

                <div style={{ display: "grid", gap: 10, minHeight: 180 }}>
                  {cycleOrders.map((o) => {
                    const rid = String(o?.request_id || "");
                    const status = String(o?.status || "").toUpperCase();
                    const isCancelled = status === "CANCELLED";
                    const statusLabel = status === "CONFIRMED" ? "REQUESTED" : status;
                    const title = String(o?.product_name || "") || String(o?.free_text || "");
                    const qty = String(o?.quantity || "");
                    const url = String(o?.hktvmall_url || "");
                    const who = String(o?.requester || "");
                    const when = String(o?.created_at || "");
                    const cancelReason = String(o?.cancel_reason || "");

                    return (
                      <div
                        key={rid}
                        style={{
                          border: `1px solid ${theme.border}`,
                          borderRadius: 14,
                          padding: "10px 12px",
                          background: isCancelled ? "rgba(17,24,39,0.04)" : "rgba(255,255,255,0.95)",
                          opacity: isCancelled ? 0.75 : 1,
                          display: "grid",
                          gridTemplateColumns: "minmax(0, 1fr) auto",
                          gap: 12,
                          alignItems: "start",
                        }}
                      >
                        <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
                          <div style={{ fontWeight: 900, fontSize: 13, paddingRight: 6, minWidth: 0, overflow: "hidden" }}>
                            {url ? (
                              <a
                                href={url}
                                target="_blank"
                                rel="noreferrer"
                                title={url}
                                style={{
                                  color: theme.accent,
                                  textDecoration: "none",
                                  display: "block",
                                  maxWidth: "100%",
                                  paddingRight: 6,
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {title || url}
                              </a>
                            ) : (
                              title || "(item)"
                            )}
                            {qty ? <span style={{ fontWeight: 800, color: theme.subtext }}> ×{qty}</span> : null}
                          </div>
                          <div style={{ fontSize: 12, color: theme.subtext }}>
                            {rid} · {who} · {when} · {statusLabel || ""}
                          </div>
                          {null}
                          {isCancelled && cancelReason ? (
                            <div style={{ fontSize: 12, color: theme.subtext }}>{cancelReason}</div>
                          ) : null}
                        </div>

                        <div style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
                          <button
                            type="button"
                            disabled={isCancelled}
                            onClick={() => cancelOrder(rid)}
                            title={isCancelled ? "Already cancelled" : "Cancel order"}
                            style={{
                              width: 34,
                              height: 34,
                              borderRadius: 10,
                              border: `1px solid ${theme.border}`,
                              background: isCancelled ? "rgba(255,255,255,0.70)" : "rgba(255,255,255,0.95)",
                              cursor: isCancelled ? "not-allowed" : "pointer",
                              fontWeight: 900,
                              color: "rgba(185,28,28,0.85)",
                            }}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : null}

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
                Pantry Requests
              </div>

              <button
                type="button"
                onClick={() => setOrdersOpen(true)}
                style={{
                  fontSize: 12,
                  color: "rgba(17,24,39,0.78)",
                  textDecoration: "none",
                  border: `1px solid ${theme.border}`,
                  padding: "7px 10px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.85)",
                  cursor: "pointer",
                }}
              >
                View Requests
              </button>
            </div>
          ) : null}

          <div style={{ padding: 16 }}>
            {uiAlert ? (
              <div
                style={{
                  marginBottom: 12,
                  padding: "10px 12px",
                  borderRadius: 12,
                  border: `1px solid ${theme.border}`,
                  background: "rgba(249,115,22,0.10)",
                  color: "rgba(17,24,39,0.85)",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                {uiAlert}
              </div>
            ) : null}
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
                  Enter your work email (@mitrade.com or @tradingkey.com) for a one-time sign-in link.
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: 10 }}>
                  <input
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    placeholder="you@mitrade.com / you@tradingkey.com"
                    style={{
                      width: "100%",
                      padding: "12px 12px",
                      borderRadius: 12,
                      border: `1px solid ${theme.border}`,
                      background: "rgba(255,255,255,0.98)",
                      color: theme.text,
                      outline: "none",
                      fontSize: 16,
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
                    A sign-in link has been sent.
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <div
                  ref={scrollRef}
                  className="hp-scroll"
                  style={{
                    height: "55svh",
                    minHeight: 260,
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
                      overflowWrap: "anywhere",
                      wordBreak: "break-word",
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
                    {m.text === "__TYPING__" || m.text === "__SEARCHING__" || m.text === "__RECORDING__" ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }} aria-label="Working">
                        <span className="hp-typing">
                          <span />
                          <span />
                          <span />
                        </span>
                      </span>
                    ) : (
                      renderRichText(m.text)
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

                <div
                  style={{
                    marginTop: 10,
                    fontSize: 11,
                    color: theme.muted,
                    textAlign: "center",
                  }}
                >
                  Powered by <span style={{ fontWeight: 900 }}>LumenAI</span>
                </div>

              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
