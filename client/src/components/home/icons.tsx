import type { SVGProps } from "react";

export function LogoMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth={6} aria-hidden {...props}>
      <circle cx="15" cy="14.5" r="10" />
      <path d="M20 23.5h9.5" />
    </svg>
  );
}

export function FlashcardsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <rect x="4.5" y="6" width="10" height="14" rx="2" transform="rotate(-14 9.5 13)" />
      <path d="M17.6 4.2l-.9 4.2M20.8 5.6l-1.4 3.4" />
    </svg>
  );
}
