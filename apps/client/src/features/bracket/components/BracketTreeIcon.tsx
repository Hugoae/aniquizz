/** Same mark as the winner screen's final-board button. */
export function BracketTreeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M4 6h5v4M4 18h5v-4M9 8v8M9 12h4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17 9h4M17 15h4M17 9v6M13 12h4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
