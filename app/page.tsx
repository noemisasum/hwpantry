"use client"; 

export default function Home() {
  const logoUrl =
    "https://www.hwtech.hk/wp-content/uploads/2019/04/HW-Technology_Logo_V.png";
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
      <div style={{ width: "100%", maxWidth: 980, marginTop: 36 }}>
        <header
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            marginBottom: 18,
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              background: "rgba(255,255,255,0.06)",
              border: "1px solid rgba(255,255,255,0.10)",
              display: "grid",
              placeItems: "center",
              overflow: "hidden",
            }}
          >
            {/* Using remote logo for now; we can move it into /public later */}
            <img
              src={logoUrl}
              alt="HWTech"
              style={{ width: 40, height: 40, objectFit: "contain" }}
            />
          </div>

          <div style={{ lineHeight: 1.1 }}>
            <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: 0.2 }}>
              HW Pantry
            </div>
            <div style={{ fontSize: 13, color: "rgba(234,241,255,0.70)" }}>
              HKTVMall-only orders · Monthly cutoff by HK working days
            </div>
          </div>
        </header>

        <section
          style={{
            borderRadius: 20,
            padding: 22,
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.10)",
            boxShadow: "0 26px 70px rgba(0,0,0,0.55)",
            backdropFilter: "blur(10px)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 34, lineHeight: 1.12 }}>
                Pantry orders, the clean way.
              </h1>
              <p style={{ marginTop: 10, marginBottom: 0, color: "rgba(234,241,255,0.78)" }}>
                Type an item and we’ll suggest HKTVMall matches. You confirm by selecting 1–5.
              </p>
            </div>

            <div
              style={{
                padding: "10px 12px",
                borderRadius: 16,
                border: "1px solid rgba(34,227,135,0.28)",
                background:
                  "linear-gradient(180deg, rgba(34,227,135,0.12), rgba(46,150,219,0.06))",
                color: "rgba(234,241,255,0.85)",
                fontSize: 13,
                height: "fit-content",
              }}
            >
              Status: <b>Live</b> (MVP)
              <div style={{ marginTop: 6, color: "rgba(234,241,255,0.65)" }}>
                Sheets + monthly close: next step
              </div>
            </div>
          </div>

          <div
            style={{
              marginTop: 18,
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
                background: "rgba(5,8,20,0.65)",
                color: "#EAF1FF",
                outline: "none",
                fontSize: 14,
              }}/>

            {/* No onClick yet (keeps build/server rendering happy) */}
            <a
              href="https://www.hktvmall.com/hktv/en/search_a"
              target="_blank"
              rel="noreferrer"
              style={{
                padding: "14px 16px",
                borderRadius: 14,
                border: "1px solid rgba(34,227,135,0.40)",
                background:
                  "linear-gradient(180deg, rgba(34,227,135,0.95), rgba(34,227,135,0.70))",
                color: "#04110B",
                fontWeight: 800,
                textDecoration: "none",
                whiteSpace: "nowrap",
                boxShadow: "0 14px 40px rgba(34,227,135,0.18)",
              }}
            >
              Search HKTVMall
            </a>
          </div>

          <div style={{ marginTop: 16, display: "flex", gap: 10, flexWrap: "wrap", fontSize: 13 }}>
            {[
              "Rule: must match an HKTVMall product",
              "Confirm by selecting 1–5",
              "Monthly close: last HK working day 23:59",
            ].map((t) => (
              <span
                key={t}
                style={{
                  padding: "7px 10px",
                  borderRadius: 999,
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.04)",
                  color: "rgba(234,241,255,0.72)",
                }}
              >
                {t}
              </span>
            ))}
          </div>
        </section>

        <footer style={{ marginTop: 14, color: "rgba(234,241,255,0.55)", fontSize: 12 }}>
          © {new Date().getFullYear()} HW Pantry · Powered by Vercel
        </footer>
      </div>
    </main>
  );
}

    
