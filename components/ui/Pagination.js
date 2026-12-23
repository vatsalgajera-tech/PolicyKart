"use client";

import { useMemo, useState } from "react";

export function usePagination(items, defaultPageSize = 10) {
  const [page, setPage] = useState(1);
  const pageSize = defaultPageSize;

  const safeItems = useMemo(() => (Array.isArray(items) ? items : []), [items]);
  const totalItems = safeItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startIndex = totalItems === 0 ? 0 : (currentPage - 1) * pageSize;
  const endIndex = Math.min(totalItems, startIndex + pageSize);

  const pagedItems = useMemo(
    () => safeItems.slice(startIndex, endIndex),
    [safeItems, startIndex, endIndex]
  );

  return {
    pagedItems,
    page: currentPage,
    setPage,
    pageSize,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    paginationProps: {
      page: currentPage,
      totalPages,
      totalItems,
      onPageChange: setPage,
    },
  };
}

function getPageNumbers(current, total) {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push("ellipsis-left");
  for (let p = left; p <= right; p += 1) pages.push(p);
  if (right < total - 1) pages.push("ellipsis-right");
  pages.push(total);
  return pages;
}

export default function Pagination({
  page,
  totalPages,
  totalItems,
  onPageChange,
  stickBottom = true,
}) {
  if (!totalItems || totalItems <= 0) return null;

  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div
      className={`flex items-center justify-center gap-1.5 text-xs ${stickBottom ? "mt-auto pt-2" : "pt-1"
        }`}
    >
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        className="px-2.5 py-1.5 rounded-[7px] border border-[#e2e8f0] bg-white text-[#334155] font-semibold hover:bg-[#f0fdfa] hover:text-[#0f766e] hover:border-[#99f6e4] transition cursor-pointer disabled:opacity-45 disabled:pointer-events-none"
      >
        ← Prev
      </button>

      <div className="inline-flex items-center gap-1">
        {pageNumbers.map((item) =>
          typeof item === "string" ? (
            <span key={item} className="px-1.5 text-[#94a3b8] select-none">
              …
            </span>
          ) : (
            <button
              key={item}
              type="button"
              onClick={() => onPageChange(item)}
              aria-current={item === page ? "page" : undefined}
              className={`min-w-[30px] h-[30px] px-2 rounded-[7px] border font-semibold tabular-nums transition cursor-pointer ${item === page
                  ? "bg-[#0f766e] text-white border-[#0f766e] shadow-sm"
                  : "bg-white text-[#334155] border-[#e2e8f0] hover:bg-[#f0fdfa] hover:text-[#0f766e] hover:border-[#99f6e4]"
                }`}
            >
              {item}
            </button>
          )
        )}
      </div>

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        className="px-2.5 py-1.5 rounded-[7px] border border-[#e2e8f0] bg-white text-[#334155] font-semibold hover:bg-[#f0fdfa] hover:text-[#0f766e] hover:border-[#99f6e4] transition cursor-pointer disabled:opacity-45 disabled:pointer-events-none"
      >
        Next →
      </button>
    </div>
  );
}
