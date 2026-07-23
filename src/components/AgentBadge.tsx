const COLORS = [
  "bg-emerald-500",
  "bg-purple-600",
  "bg-green-600",
  "bg-orange-500",
  "bg-pink-600",
  "bg-emerald-500",
  "bg-emerald-500",
  "bg-red-600",
];

function agentColor(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return COLORS[Math.abs(hash) % COLORS.length];
}

export default function AgentBadge({
  name,
  avatarUrl,
}: {
  name?: string | null;
  avatarUrl?: string | null;
}) {
  if (!name) return <span className="text-slate-400 dark:text-slate-500 text-sm">—</span>;

  return (
    <div className="flex items-center gap-2 min-w-0">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className="w-7 h-7 rounded-full object-cover flex-shrink-0"
        />
      ) : (
        <div
          className={`w-7 h-7 rounded-full ${agentColor(name)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}
        >
          {name.charAt(0).toUpperCase()}
        </div>
      )}
      <span className="text-sm font-medium truncate">{name}</span>
    </div>
  );
}
