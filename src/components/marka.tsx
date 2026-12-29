import clsx from "clsx";
import { useId } from "react";

/**
 * Staj Takip logosu: kepli öğrenci, onaylanmış belgesini iki eliyle göğsünde tutuyor.
 * Sekme ve telefon simgeleri aynı çizimin `docs/logo` içindeki kare ve küçük halleridir.
 */
export function Logo({ className, title }: { className?: string; title?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" className={clsx("shrink-0", className)} role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true} aria-label={title}>
      <clipPath id={`${id}k`}><rect width="64" height="64" rx="17" /></clipPath>
      <g clipPath={`url(#${id}k)`}>
        <rect width="64" height="64" fill="#2c4be0" />
        <path d="M6 66V54c0-9 7-15 16-15h20c9 0 16 6 16 15v12z" fill="#14237a" />
        <circle cx="32" cy="24.5" r="11" fill="#ffd3ae" />
        {/* kep ve püskülü */}
        <path d="M21.4 15.9V22c0 2 4.7 3.4 10.6 3.4S42.6 24 42.6 22v-6.1z" fill="#0d1753" />
        <path d="M32 6.3l19 7.9-19 7.8-19-7.8z" fill="#0d1753" />
        <path d="M46.6 15.9v9.5" stroke="#e5202e" strokeWidth="2.9" strokeLinecap="round" />
        <circle cx="46.6" cy="27" r="2.6" fill="#e5202e" />
        {/* belge, onay işareti ve eller */}
        <rect x="18" y="37" width="28" height="32" rx="3.5" fill="#fff" />
        <path d="m25 50 5 5 9-10" fill="none" stroke="#e5202e" strokeWidth="4.6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="17.5" cy="54" r="4.6" fill="#ffd3ae" />
        <circle cx="46.5" cy="54" r="4.6" fill="#ffd3ae" />
      </g>
    </svg>
  );
}

/**
 * Staj asistanı işareti: konuşma balonu, içinde kaynağa bağlanan satırlar (asistan yalnızca
 * belgeden yanıt verir). Yeşil nokta "doğrulanmış yanıt"ı gösterir.
 */
export function AsistanIsareti({ className, title }: { className?: string; title?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" className={clsx("shrink-0", className)} role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id={`${id}z`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5b6bff" />
          <stop offset="1" stopColor="#1d27b8" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="16" fill={`url(#${id}z)`} />
      {/* balon */}
      <path d="M9 10.5a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v6.2a3 3 0 0 1-3 3h-4.6l-3.6 3v-3H12a3 3 0 0 1-3-3z" fill="#fff" />
      {/* belge satırları */}
      <path d="M12.6 11.6h6.8M12.6 14.6h4.4" stroke="#2231dd" strokeWidth="1.6" strokeLinecap="round" />
      {/* doğrulandı noktası */}
      <circle cx="22.6" cy="9.2" r="3.1" fill="#7ef0b0" stroke="#2231dd" strokeWidth="1.4" />
    </svg>
  );
}
