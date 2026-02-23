"use cleint"; 

export default function Home() {return(
    <main
      style={{
        minHeight: "100vh",
        background:
          "radial-gradient(1200px 600px at 20% 10%, rgba(16,185,129,0.25), transparent 60%)," +
          "radial-gradient(900px 500px at 90% 20%, rgba(59,130,246,0.25), transparent 55%)," +
          "linear-gradient(180deg, #070A10 0%, #0B1020 100%)",
        color: "#E8EEF9",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        fontFamily:
          'ui-sans-serif, system-ui, -apple-system, Segoe UI, Roboto, Helvetica, Arial, "Apple Color Emoji", "Segoe UI Emoji"',
      }}
    >
      <div style={{ width: "100%", maxWidth: 920 }}>
        <header style={{ marginBottom: 18, display: "flex", gap: 10, alignItems: "center" }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 12,
              background: "rgba(255,255,255,0.08)",
              border: "1px solid rgba(255,255,255,0.12)",
              display: "grid",
              placeItems: "center",
              boxShadow: "0 12px 30px rgba(0,0,0,0.35)",
            }}
          >
            HW
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700, letterSpacing: 0.2 }}>HW Pantry</div>
            <div style={{ fontSize: 13, color: "rgba(232,238,249,0.70)" }}>
              HKTVMall-only pantry orders · Monthly cutoff by HK working days
            </div>
          </div>
        </header>

        <section
          style={{
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.10)",
            borderRadius: 18,
            padding: 22,
            boxShadow: "0 22px 60px rgba(0,0,0,0.45)",
            backdropFilter: "blur(10px)",
          }}
        >
          <h1 style={{ margin: 0, fontSize: 34, lineHeight: 1.15 }}>
            Tell me what you want to buy.
          </h1>
          <p style={{ marginTop: 10, marginBottom: 18, color: "rgba(232,238,249,0.78)" }}>
            Paste a HKTVMall link, or type an item and I’ll suggest matching products to confirm.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr auto",
              gap: 10,
              alignItems: "center",
            }}
          >
            <input
              placeholder='Try: "gummy bears", "oat milk 1L x 2", or paste a HKTVMall link'
              style={{
                width: "100%",
                padding: "14px 14px",
                borderRadius: 14,
                border: "1px solid rgba(255,255,255,0.14)",
                background: "rgba(7,10,16,0.65)",
                color: "#E8EEF9",
                outline: "none",
                fontSize: 14,
              }}
            />
            <button
              style={{
                padding: "14px 16px",
                borderRadius: 14,
                border: "1px solid rgba(16,185,129,0.35)",
                background: "linear-gradient(180deg, rgba(16,185,129,0.95), rgba(16,185,129,0.75))",
                color: "#04110B",
                fontWeight: 700,
                cursor: "pointer",
                whiteSpace: "nowrap",
              }}
              onClick={() => alert("Next step: wire this to /api/search")}
            >
              Search HKTVMall
            </button>
          </div>

          <div
            style={{
              marginTop: 16,
              display: "flex",
              gap: 10,
              flexWrap: "wrap",
              color: "rgba(232,238,249,0.70)",
              fontSize: 13,
            }}
          >
            <span
              style={{
                padding: "6px 10px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.04)",
              }}
            >
              Rule: must match an HKTVMall product
            </span>
            <span
              style={{
                padding: "6px 10px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.04)",
              }}
            >
              You confirm by selecting 1–5
            </span>
            <span
              style={{
                padding: "6px 10px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.04)",
              }}
            >
              Monthly close: last HK working day 23:59
            </span>
          </div>
        </section>

        <footer style={{ marginTop: 14, color: "rgba(232,238,249,0.55)", fontSize: 12 }}>
          MVP build · Powered by Vercel · Data will be stored in Google Sheets (next step)
        </footer>
      </div>
    </main>
  );
}
