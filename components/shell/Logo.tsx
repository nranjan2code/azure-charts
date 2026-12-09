export function Logo({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="ac-g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--accent)" />
          <stop offset="1" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <path d="M16 2 28.1 9v14L16 30 3.9 23V9Z" fill="none" stroke="url(#ac-g)" strokeWidth="1.6" />
      <rect x="11" y="16" width="2.6" height="6" rx="0.8" fill="url(#ac-g)" />
      <rect x="14.7" y="12.5" width="2.6" height="9.5" rx="0.8" fill="url(#ac-g)" />
      <rect x="18.4" y="9" width="2.6" height="13" rx="0.8" fill="url(#ac-g)" />
    </svg>
  );
}
