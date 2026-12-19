import type { SVGProps } from "react";

/** The two-tile "Match" mark used in the header and the study mode menu. */
export function MatchIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" {...props}>
      <rect x="2" y="5" width="20" height="13" rx="4" className="fill-primary" />
      <path d="M8 11.5h8" className="stroke-primary-foreground" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="12" y="15" width="18" height="12" rx="4" className="fill-info stroke-background" strokeWidth="2" />
      <path d="M18 21h6" className="stroke-primary-foreground" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function ReadyToPlayIllustration() {
  return (
    <svg viewBox="0 0 200 220" fill="none" aria-hidden="true" className="h-[200px] w-[182px]">
      <g transform="rotate(-15 100 110)">
        <rect x="22" y="22" width="72" height="84" rx="6" className="fill-illo-sheet stroke-illo-green" strokeWidth="4" />
        <path
          d="M58 52c-7-11-22-3-16 10 4 9 16 16 16 16s12-7 16-16c6-13-9-21-16-10Z"
          className="fill-illo-rose"
        />
        <path d="M52 50l-4-8m12 6 2-9" className="stroke-info" strokeWidth="4" strokeLinecap="round" />
        <rect x="106" y="22" width="72" height="84" rx="6" className="fill-illo-teal" />
        <rect x="22" y="118" width="72" height="84" rx="6" className="fill-illo-teal" />
        <rect x="106" y="118" width="72" height="84" rx="6" className="fill-illo-sheet stroke-illo-green" strokeWidth="4" />
        <path d="M124 152h36M130 166h24" className="stroke-illo-track" strokeWidth="7" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function PartyIllustration() {
  return (
    <svg viewBox="0 0 200 130" fill="none" aria-hidden="true" className="h-[130px] w-[200px] shrink-0">
      <path d="M112 30 196 104c4 4 2 9-4 9l-90-4c-8 0-12-8-8-18Z" className="fill-illo-yellow" />
      <path d="M112 30c-10 14-20 44-18 61 1 9 6 16 12 18 0-22 6-52 18-68Z" className="fill-warning/70" />
      <g strokeWidth="6" strokeLinecap="round" fill="none">
        <path d="M52 30c8-10 20-4 16 6-3 8-16 6-14-4 3-10 22-8 34 2" className="stroke-info" />
        <path d="M4 66c10-8 24-2 22 8-2 9-15 9-15 0 0-8 14-12 22-8" className="stroke-primary" />
        <path d="M52 74c6-6 12-2 18-8" className="stroke-illo-green" />
        <path d="M60 110c2-12 12-20 26-20" className="stroke-illo-pink" />
        <path d="M22 38c6-4 10 4 18 2" className="stroke-warning" />
        <path d="M50 6l4 6" className="stroke-illo-pink" />
        <path d="M96 10l4 8" className="stroke-primary" />
        <path d="M26 100l8 2" className="stroke-illo-yellow" />
        <path d="M36 124l6-8" className="stroke-warning" />
      </g>
    </svg>
  );
}
