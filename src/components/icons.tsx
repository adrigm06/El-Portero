interface IconProps {
  className?: string;
}

const BASE = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: "false" as const,
};

export function IconoPuerta({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M5 21V5.5A2.5 2.5 0 0 1 7.5 3h9A2.5 2.5 0 0 1 19 5.5V21" />
      <path d="M3 21h18" />
      <path d="M9 8h6v4H9z" />
      <path d="M9 15h6v3H9z" />
      <circle cx="15.4" cy="13.2" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12" cy="10" r="1.1" />
    </svg>
  );
}

export function IconoMenu({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </svg>
  );
}

export function IconoCerrar({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function IconoCandado({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
      <circle cx="12" cy="15.2" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconoCheck({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M4.5 12.5l5 5 10-11" />
    </svg>
  );
}

export function IconoEscudo({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M12 3l7 3v5.5c0 4.4-2.9 7.8-7 9.5-4.1-1.7-7-5.1-7-9.5V6l7-3z" />
      <path d="M9.2 12.1l2 2 3.6-4" />
    </svg>
  );
}

export function IconoFlecha({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

export function IconoEnviar({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M4 11.5L20 4l-6.5 16-3.2-6.3L4 11.5z" />
    </svg>
  );
}

export function IconoAlerta({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M12 4l9 15.5H3L12 4z" />
      <path d="M12 10v4.2" />
      <circle cx="12" cy="16.9" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconoReloj({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function IconoTrofeo({ className }: IconProps) {
  return (
    <svg {...BASE} className={className}>
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <path d="M8 5.5H5.5A2.5 2.5 0 0 0 8 10" />
      <path d="M16 5.5h2.5A2.5 2.5 0 0 1 16 10" />
      <path d="M12 13v3.5" />
      <path d="M8.5 20h7" />
      <path d="M9.5 16.5h5V20h-5z" />
    </svg>
  );
}
