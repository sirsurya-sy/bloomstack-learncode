interface BloomLogoMarkProps {
  className?: string;
  size?: number;
}

/**
 * Borderless curly-brace logomark representing structured code learning.
 */
export function BloomLogoMark({
  className = "h-7 w-7 shrink-0",
  size = 28,
}: BloomLogoMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M26 10C20 10 18 13 18 18V26C18 30 14 32 11 32C14 32 18 34 18 38V46C18 51 20 54 26 54"
        stroke="var(--md-sys-color-primary)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M38 10C44 10 46 13 46 18V26C46 30 50 32 53 32C50 32 46 34 46 38V46C46 51 44 54 38 54"
        stroke="var(--md-sys-color-primary)"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
