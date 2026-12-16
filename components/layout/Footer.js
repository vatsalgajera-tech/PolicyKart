export default function Footer() {
  return (
    <footer
      className="w-full py-3.5 px-6 text-center text-[0.82rem] text-[#64748b] shrink-0"
      style={{
        background: "linear-gradient(to bottom, transparent 0%, rgba(15, 118, 110, 0.09) 100%)",
      }}
    >
      © {new Date().getFullYear()} <span className="font-semibold text-[#0f766e]">PolicyKart</span> — IRDAI-Aligned Insurance Distribution Portal
    </footer>
  );
}
