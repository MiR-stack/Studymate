import type { SVGProps } from "react";

/** The two-sheet "Test" mark used in the header and the set-up window. */
export function TestIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" {...props}>
      <path d="M11 2h10l8 8v14a4 4 0 0 1-4 4H11Z" className="fill-info" />
      <path d="M3 9a4 4 0 0 1 4-4h10l7 7v14a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" className="fill-primary" />
      <path d="M8 18h9M8 23h6" className="stroke-primary-foreground" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}
