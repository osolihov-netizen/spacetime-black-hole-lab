export function Logo({ className = "size-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <ellipse cx="32" cy="32" rx="26" ry="8" fill="none" stroke="var(--amber)" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="11" fill="var(--background)" stroke="var(--primary)" strokeWidth="1.5" />
    </svg>
  );
}
