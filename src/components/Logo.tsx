interface LogoProps {
  inverted?: boolean;
}

export function Logo({ inverted = false }: LogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none whitespace-nowrap shrink-0">
      <div
        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
          inverted
            ? 'bg-white/15 text-white border border-white/20'
            : 'bg-[#6D28D9] text-white'
        }`}
        aria-hidden="true"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H17a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6.5A2.5 2.5 0 0 1 4 18.5v-13Z" />
          <path d="M8.5 8h7" />
          <path d="M8.5 12h7" />
          <path d="M8.5 16h4.5" />
        </svg>
      </div>
      <span
        className={`font-display text-[17px] font-bold tracking-[-0.02em] ${
          inverted ? 'text-white' : 'text-[#171622]'
        }`}
      >
        MyNotes
      </span>
    </div>
  );
}
