export function CupIcon({ size = 20, filled = true }: { size?: number; filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M7 3h10l-1.5 14h-7L7 3z"
        fill={filled ? '#f59e0b' : 'transparent'}
        stroke={filled ? '#d97706' : '#6b7280'}
        strokeWidth="1.5"
      />
      <ellipse cx="12" cy="3" rx="5" ry="1" fill={filled ? '#fbbf24' : 'transparent'} stroke={filled ? '#d97706' : '#6b7280'} strokeWidth="1" />
      <path d="M10 17h4v2h-4z" fill={filled ? '#f59e0b' : '#6b7280'} />
      <path d="M8 19h8v1H8z" fill={filled ? '#d97706' : '#6b7280'} />
    </svg>
  );
}
