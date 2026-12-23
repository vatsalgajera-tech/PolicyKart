"use client";

/**
 * Reusable vertical bar chart styled to match PolicyKart's card and palette system.
 * Uses a dedicated bar-track container so 100%-height bars never collide with value or axis labels.
 */
export default function MetricBarChart({
  title,
  subtitle,
  items = [],
  formatValue = (v) => String(v),
  loading = false,
}) {
  const maxVal = Math.max(1, ...items.map((item) => Number(item.value || 0)));

  return (
    <div className="pk-card p-5 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <div>
          <h2 className="text-sm font-bold text-[#0f172a]">{title}</h2>
          {subtitle ? <p className="text-[11px] text-[#64748b] mt-0.5">{subtitle}</p> : null}
        </div>
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          {items.map((item) => (
            <div key={item.label} className="inline-flex items-center gap-1.5 text-[11px] text-[#475569]">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="font-medium">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="pt-2">
        <div className="grid gap-3 sm:gap-5 items-end" style={{ gridTemplateColumns: `repeat(${Math.max(1, items.length)}, minmax(0, 1fr))` }}>
          {items.map((item) => {
            const num = Number(item.value || 0);
            const pct = maxVal > 0 ? (num / maxVal) * 100 : 0;
            const barHeight = num > 0 ? `${Math.max(8, Math.round(pct))}%` : "4px";
            const bg = item.gradient || item.color;

            return (
              <div key={item.label} className="min-w-0 flex flex-col items-center group">
                <span className="text-xs font-bold text-[#0f172a] tabular-nums mb-2 truncate max-w-full">
                  {loading ? "—" : formatValue(num)}
                </span>

                <div className="w-full flex justify-center border-b border-[#e2e8f0]">
                  <div className="w-full max-w-[68px] h-36 sm:h-40 rounded-t-[10px] bg-[#f8fafc] border border-b-0 border-[#e2e8f0]/80 flex items-end overflow-hidden">
                    <div
                      className="w-full rounded-t-[8px] transition-all duration-300 group-hover:brightness-105"
                      style={{
                        height: barHeight,
                        background: bg,
                        boxShadow: num > 0 ? "0 -2px 10px rgba(15, 23, 42, 0.08)" : "none",
                        opacity: num > 0 ? 1 : 0.4,
                      }}
                      title={`${item.label}: ${formatValue(num)}`}
                    />
                  </div>
                </div>

                <span className="text-[11px] font-medium text-[#475569] text-center mt-2 leading-tight min-h-[28px]">
                  {item.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
