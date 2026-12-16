import {
  ComposedChart, Area, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from "recharts";

const fmt = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export default function ForecastChart({ history, forecast, label = "Next month" }) {
  const data = [
    ...history.map((h) => ({ month: h.month, actual: h.expenses })),
    forecast?.status === "ok"
      ? {
          month: label,
          forecast: forecast.predicted,
          band: [forecast.lower, forecast.upper],
        }
      : null,
  ].filter(Boolean);

  return (
    <ResponsiveContainer width="100%" height={300}>
      <ComposedChart data={data}>
        <XAxis dataKey="month" stroke="#64748b" />
        <YAxis stroke="#64748b" tickFormatter={fmt} />
        <Tooltip formatter={(v) => (Array.isArray(v) ? v.map(fmt).join(" – ") : fmt(v))} />
        <Area dataKey="band" stroke="none" fill="#22d3ee" fillOpacity={0.15} />
        <Line dataKey="actual" stroke="#e2e8f0" dot={false} />
        <Line dataKey="forecast" stroke="#22d3ee" strokeDasharray="5 5" dot />
      </ComposedChart>
    </ResponsiveContainer>
  );
}
