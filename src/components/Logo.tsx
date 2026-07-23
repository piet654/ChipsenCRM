/** Sidebar — 40px logo, 16px/700 name, 11px uppercase subtitle */
export function LogoSidebar({ teamName }: { teamName?: string | null }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <img src="/favicon.png" alt="Chipsen" width={512} height={512} style={{ width: 40, height: 40, flexShrink: 0 }} draggable={false} />
      <div style={{ minWidth: 0 }}>
        <p style={{ fontSize: 16, fontWeight: 700, color: "#F8FAFC", lineHeight: 1.25, letterSpacing: "-.01em", margin: 0 }}>Chipsen</p>
        {teamName && (
          <p style={{ fontSize: 11, fontWeight: 600, color: "rgba(255,255,255,.65)", letterSpacing: ".15em", textTransform: "uppercase", margin: "2px 0 0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 160 }}>
            {teamName}
          </p>
        )}
      </div>
    </div>
  );
}

/** Login / Register header — large, dark background */
export function LogoHeader() {
  return (
    <div className="flex items-center gap-5">
      <img src="/favicon.png" alt="Chipsen" width={512} height={512} className="w-20 h-20" draggable={false} />
      <div>
        <p className="text-5xl font-bold text-white tracking-tight">Chipsen</p>
        <p className="text-base text-slate-400 mt-1">AI CRM for ambitious real estate agents.</p>
      </div>
    </div>
  );
}

/** Light backgrounds — 404, error pages */
export function LogoLight({ height }: { height?: number }) {
  return (
    <div className="flex items-center gap-3">
      <img src="/favicon.png" alt="Chipsen" width={512} height={512} className="w-10 h-10 flex-shrink-0" draggable={false} />
      <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Chipsen</p>
    </div>
  );
}

/** Dark backgrounds — mobile top bar etc. */
export function LogoDark({ height }: { height?: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.png" alt="Chipsen" width={512} height={512} className="w-7 h-7 flex-shrink-0" draggable={false} />
      <p className="font-bold text-white text-sm leading-tight">Chipsen</p>
    </div>
  );
}

/** Icon only — favicon (used via layout.tsx metadata) */
export default function LogoIcon({ size }: { size?: number }) {
  return (
    <img src="/favicon.png" alt="Chipsen" width={512} height={512} className="w-10 h-10" draggable={false} />
  );
}
