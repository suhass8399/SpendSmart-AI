import { useEffect, useState } from "react";
import ForecastChart from "./ForecastChart";

// Standalone dashboard card. Place it beside your existing Transactions card.
// Styling uses plain inline values so it works without knowing your theme file;
// swap the colors for your dark theme tokens.
const fmt = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const card = {
  background: "#111827",
  border: "1px solid #1f2937",
  borderRadius: 16,
  padding: 20,
  color: "#e2e8f0",
  boxShadow: "0 8px 24px rgba(0,0,0,0.35)",
};

const muted = { color: "#64748b", fontSize: 12, letterSpacing: 0.4, textTransform: "uppercase" };

export default function PredictiveLabCard({ onOpenLab }) {
  const [state, setState] = useState({ loading: true, data: null, error: null });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/predictive-lab/forecast/", { credentials: "include" })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => !cancelled && setState({ loading: false, data, error: null }))
      .catch((err) => !cancelled && setState({ loading: false, data: null, error: err.message }));
    return () => { cancelled = true; };
  }, []);

  const { loading, data, error } = state;
  const total = data?.total_expenses;
  const ready = total?.status === "ok";

  return (
    <section style={card} aria-label="Predictive Finance Lab">
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <div>
          <div style={muted}>Predictive Finance Lab</div>
          <h3 style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 600 }}>Next month outlook</h3>
        </div>
        {onOpenLab && (
          <button
            type="button"
            onClick={onOpenLab}
            style={{
              background: "transparent", color: "#22d3ee", border: "1px solid #155e75",
              borderRadius: 8, padding: "6px 12px", cursor: "pointer", fontSize: 13,
            }}
          >
            Open lab
          </button>
        )}
      </header>

      {loading && <div style={{ color: "#64748b" }}>Running forecast…</div>}

      {!loading && error && (
        <div style={{ color: "#f87171" }}>Couldn't load the forecast ({error}).</div>
      )}

      {!loading && !error && data?.status === "no_data" && (
        <div style={{ color: "#64748b" }}>Add some transactions to see a forecast.</div>
      )}

      {!loading && !error && data && data.status !== "no_data" && (
        <>
          {ready ? (
            <div style={{ display: "flex", gap: 24, flexWrap: "wrap", marginBottom: 12 }}>
              <div>
                <div style={muted}>Predicted spend</div>
                <div style={{ fontSize: 24, fontWeight: 700, color: "#22d3ee" }}>{fmt(total.predicted)}</div>
                <div style={{ color: "#64748b", fontSize: 12 }}>
                  Range {fmt(total.lower)} – {fmt(total.upper)}
                </div>
              </div>
              <div>
                <div style={muted}>Confidence</div>
                <div style={{ fontSize: 16, fontWeight: 600, textTransform: "capitalize" }}>{total.confidence}</div>
                <div style={{ color: "#64748b", fontSize: 12 }}>Model: {total.model.replace("_", " ")}</div>
              </div>
            </div>
          ) : (
            <div style={{ color: "#64748b", marginBottom: 12 }}>
              Need at least {total?.required ?? 6} months of history for a forecast
              (you have {total?.months_available ?? 0}).
            </div>
          )}
          <ForecastChart history={data.history} forecast={total} />
        </>
      )}
    </section>
  );
}
