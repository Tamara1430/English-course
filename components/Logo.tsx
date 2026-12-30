type LogoProps = {
  size?: number;
  withText?: boolean;
  tone?: "dark" | "light";
  className?: string;
};

export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#1d2a44" />
      <path
        d="M21.2 10.6c-1.2-1.6-3-2.6-5.3-2.6-3 0-5.3 1.7-5.3 4.2 0 2.6 2.3 3.4 5.4 4.1 3.2.7 5.6 1.6 5.6 4.4 0 2.6-2.4 4.3-5.6 4.3-2.4 0-4.4-1-5.7-2.8"
        fill="none"
        stroke="#f0806b"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="24.6" cy="7.4" r="2.1" fill="#f6b98f" />
    </svg>
  );
}

export default function Logo({ size = 30, withText = true, tone = "dark", className = "" }: LogoProps) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark size={size} />
      {withText && (
        <span
          className="font-display font-semibold tracking-tight"
          style={{ fontSize: size * 0.68, color: tone === "dark" ? "var(--ink)" : "#fff" }}
        >
          Skorin
        </span>
      )}
    </span>
  );
}
