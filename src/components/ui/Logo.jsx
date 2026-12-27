/**
 * The Expense Tracker mark: three rising ledger bars and a brass income coin,
 * on a solid teal tile. Same geometry as public/favicon.svg.
 */
export function Logo({ size = 32, className = '', title = '' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : 'true'}
      focusable="false"
    >
      <rect width="64" height="64" rx="14" fill="#0F766E" />
      <rect x="13" y="34" width="8" height="12" rx="2" fill="#F6F5F1" fillOpacity="0.45" />
      <rect x="25" y="26" width="8" height="20" rx="2" fill="#F6F5F1" fillOpacity="0.7" />
      <rect x="37" y="18" width="8" height="28" rx="2" fill="#F6F5F1" />
      <circle cx="49" cy="15" r="7" fill="#C9A227" />
      <path d="M49 11.5v7M45.5 15h7" stroke="#1B2430" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export default Logo;
