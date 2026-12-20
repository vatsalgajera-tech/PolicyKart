"use client";

import { getApplicationStatusMeta } from "@/lib/statuses";

const STATUS_COLORS = {
  approved: "#059669",
  pending: "#f59e0b",
  query: "#ea580c",
  rejected: "#dc2626",
  draft: "#64748b",
};

export default function StatusPieChart({ items = [], title = "Applications by Status" }) {
  const normalized = items
    .map((x) => {
      const key = String(x.status || "").toLowerCase();
      const meta = getApplicationStatusMeta(key);
      return {
        status: key,
        label: meta.label,
        count: Number(x.cnt ?? x.count ?? 0),
        color: STATUS_COLORS[key] || "#0f766e",
      };
    })
    .filter((x) => x.count > 0);

  const total = normalized.reduce((acc, item) => acc + item.count, 0);

  // Build SVG arc segments for donut/pie
  const size = 160;
  const center = size / 2;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;

  const segments = normalized.reduce((acc, item) => {
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].endOffset : 0;
    const len = total > 0 ? (item.count / total) * circumference : 0;
    acc.push({
      ...item,
      length: len,
      offset: prevOffset,
      endOffset: prevOffset + len,
    });
    return acc;
  }, []);

  return (
    <div className="pk-card p-5 flex flex-col justify-between h-full">
      <h2 className="text-sm font-bold text-[#0f172a] mb-4">{title}</h2>

      {total === 0 ? (
        <div className="h-44 flex items-center justify-center text-xs text-[#64748b]">
          No applications yet.
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-6 my-auto">
          <div className="relative shrink-0" style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="transparent"
                stroke="#f1f5f9"
                strokeWidth="22"
              />
              {segments.map((seg) => (
                <circle
                  key={seg.status}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth="22"
                  strokeDasharray={`${seg.length} ${circumference - seg.length}`}
                  strokeDashoffset={-seg.offset}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-extrabold text-[#0f172a] leading-none">{total}</span>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748b] mt-1">
                Total
              </span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2.5">
            {segments.map((seg) => {
              const pct = Math.round((seg.count / total) * 100);
              return (
                <div
                  key={seg.status}
                  className="flex items-center justify-between gap-2 text-xs border-b last:border-b-0 border-[#f1f5f9] pb-1.5 last:pb-0"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="font-semibold text-[#334155] truncate">{seg.label}</span>
                  </div>
                  <div className="font-bold text-[#0f172a] shrink-0">
                    {seg.count} <span className="text-[#64748b] font-medium">({pct}%)</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
