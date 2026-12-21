import clsx from "clsx";
import { useId } from "react";

/**
 * Staj Takip logosu: mavi zemin üzerinde başvurudan nota giden yol. İki durak (başvuru,
 * staj) ve sonda onay işareti; "takip" fikrini taşır.
 */
export function Logo({ className, title }: { className?: string; title?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 32 32" className={clsx("shrink-0", className)} role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id={`${id}z`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4a5bff" />
          <stop offset="0.55" stopColor="#2231dd" />
          <stop offset="1" stopColor="#141c9c" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id}z)`} />
      {/* yol */}
      <path d="M8.5 23.5c0-4.2 3.2-5.6 7-5.6s7-1.5 7-5.6" fill="none" stroke="#fff" strokeOpacity=".45"
        strokeWidth="2" strokeLinecap="round" strokeDasharray="0.1 3.6" />
      {/* duraklar */}
      <circle cx="8.5" cy="23.5" r="2.6" fill="#fff" />
      <circle cx="15.6" cy="17.9" r="1.9" fill="#fff" fillOpacity=".85" />
      {/* hedef: onay */}
      <circle cx="22.5" cy="9.5" r="4.6" fill="#7ef0b0" />
      <path d="m20.4 9.6 1.5 1.5 2.8-3" fill="none" stroke="#0b5a37" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Staj asistanı işareti: konuşma balonu, içinde kaynağa bağlanan satırlar (asistan yalnızca
 * belgeden yanıt verir). Logodaki yeşil nokta "doğrulanmış yanıt"ı gösterir.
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
