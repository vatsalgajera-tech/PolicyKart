"use client";

import { useState } from "react";
import { getApplicationStatusMeta } from "@/lib/statuses";

const STATUS_COLORS = {
  approved: "#059669",
  pending: "#f59e0b",
  query: "#ea580c",
  rejected: "#dc2626",
  draft: "#64748b",
};

export default function StatusPieChart({ items = [], title = "Applications by Status" }) {
  const [hoveredStatus, setHoveredStatus] = useState(null);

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
  const size = 152;
  const center = size / 2;
  const radius = 56;
  const strokeWidth = 22;
  const circumference = 2 * Math.PI * radius;

  const segments = normalized.reduce((acc, item) => {
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].endOffset : 0;
    const len = total > 0 ? (item.count / total) * circumference : 0;
    acc.push({
      ...item,
      length: len,
      offset: prevOffset,
      endOffset: prevOffset + len,
      pct: total > 0 ? Math.round((item.count / total) * 100) : 0,
    });
    return acc;
  }, []);

  const activeSegment = segments.find((seg) => seg.status === hoveredStatus) || null;

  return (
    <div className="pk-card p-5 flex flex-col justify-between h-full">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
        <h2 className="text-sm font-bold text-[#0f172a]">{title}</h2>
        <span className="text-[11px] font-medium text-[#64748b] tabular-nums">
          {total} {total === 1 ? "application" : "applications"}
        </span>
      </div>

      {total === 0 ? (
        <div className="h-44 rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0]/80 flex items-center justify-center text-xs text-[#64748b]">
          No applications yet.
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row lg:flex-col 2xl:flex-row items-center gap-5 my-auto">
          {/* Donut Chart Stage */}
          <div className="relative shrink-0 p-2 rounded-full bg-[#f8fafc] border border-[#e2e8f0]/80">
            <div className="relative" style={{ width: size, height: size }}>
              <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  strokeWidth={strokeWidth}
                  className="fill-white dark:fill-[#111c2d] stroke-[#e2e8f0] dark:stroke-[#1e293b]"
                />
                {segments.map((seg) => {
                  const isActive = hoveredStatus === seg.status;
                  const isDimmed = hoveredStatus !== null && !isActive;
                  return (
                    <circle
                      key={seg.status}
                      cx={center}
                      cy={center}
                      r={radius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth={isActive ? strokeWidth + 3 : strokeWidth}
                      strokeDasharray={`${seg.length} ${circumference - seg.length}`}
                      strokeDashoffset={-seg.offset}
                      className="transition-all duration-300 cursor-pointer"
                      style={{ opacity: isDimmed ? 0.35 : 1 }}
                      onMouseEnter={() => setHoveredStatus(seg.status)}
                      onMouseLeave={() => setHoveredStatus(null)}
                    >
                      <title>{`${seg.label}: ${seg.count} (${seg.pct}%)`}</title>
                    </circle>
                  );
                })}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none px-4 text-center">
                <span className="text-2xl font-extrabold text-[#0f172a] tabular-nums leading-none">
                  {activeSegment ? activeSegment.count : total}
                </span>
                <span
                  className="text-[10px] font-semibold uppercase tracking-wider mt-1 truncate max-w-full"
                  style={{ color: activeSegment ? activeSegment.color : "#64748b" }}
                >
                  {activeSegment ? activeSegment.label : "Total"}
                </span>
                {activeSegment ? (
                  <span className="text-[10px] font-bold text-[#64748b] tabular-nums mt-0.5">
                    {activeSegment.pct}%
                  </span>
                ) : null}
              </div>
            </div>
          </div>

          {/* Breakdown Legend Track Box */}
          <div className="flex-1 w-full rounded-[10px] bg-[#f8fafc] border border-[#e2e8f0]/80 p-2.5 space-y-1.5">
            {segments.map((seg) => {
              const isActive = hoveredStatus === seg.status;
              const isDimmed = hoveredStatus !== null && !isActive;
              return (
                <div
                  key={seg.status}
                  onMouseEnter={() => setHoveredStatus(seg.status)}
                  onMouseLeave={() => setHoveredStatus(null)}
                  className={`rounded-[7px] px-2.5 py-1.5 transition-all duration-200 cursor-pointer ${
                    isActive ? "bg-white shadow-sm" : "hover:bg-white/80"
                  }`}
                  style={{ opacity: isDimmed ? 0.5 : 1 }}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-medium text-[#334155] truncate">{seg.label}</span>
                    </div>
                    <div className="font-bold text-[#0f172a] tabular-nums shrink-0">
                      {seg.count}{" "}
                      <span className="text-[11px] text-[#64748b] font-medium">({seg.pct}%)</span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full bg-[#e2e8f0]/70 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, seg.pct)}%`,
                        backgroundColor: seg.color,
                      }}
                    />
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
