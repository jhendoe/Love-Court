import {useState} from 'react';

interface AvatarMediaProps {
  src?: string;
  alt: string;
  initials: string;
  tone?: 'green' | 'blue';
  className?: string;
  textSizeClass?: string;
}

export function AvatarMedia({
  src,
  alt,
  initials,
  tone = 'green',
  className = 'w-12 h-12 rounded-xl',
  textSizeClass = 'text-sm',
}: AvatarMediaProps) {
  const [failed, setFailed] = useState(false);

  const bgGradient =
    tone === 'blue'
      ? 'bg-gradient-to-br from-[#1D5B8C] to-[#143E61] text-[#FAF7F0]'
      : 'bg-gradient-to-br from-[#1B5E3F] to-[#113D29] text-[#FAF7F0]';

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`object-cover ${className}`}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative flex items-center justify-center overflow-hidden font-display font-bold tracking-tight select-none ${bgGradient} ${className} ${textSizeClass}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        className="absolute inset-0 w-full h-full opacity-15"
      >
        <rect x="10" y="10" width="80" height="80" fill="none" stroke="currentColor" strokeWidth="2" />
        <line x1="10" y1="50" x2="90" y2="50" stroke="currentColor" strokeWidth="2" />
        <line x1="50" y1="10" x2="50" y2="90" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span className="relative z-10">{initials}</span>
    </div>
  );
}
