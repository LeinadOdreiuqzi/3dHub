import type { FilamentFinish } from '../../types/models';

interface FilamentSwatchProps {
  colorHex: string;
  secondaryColorHex?: string;
  finish?: FilamentFinish;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-6 w-6',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
};

function buildSwatchStyle(
  colorHex: string,
  finish: FilamentFinish,
  secondaryColorHex?: string
): React.CSSProperties {
  if (finish === 'bicolor' && secondaryColorHex) {
    return {
      backgroundImage: `linear-gradient(135deg, ${colorHex} 0%, ${colorHex} 47%, ${secondaryColorHex} 53%, ${secondaryColorHex} 100%)`,
    };
  }

  if (finish === 'silk' || finish === 'metalizado') {
    return {
      backgroundColor: colorHex,
      backgroundImage:
        'linear-gradient(130deg, rgba(0,0,0,0.28) 0%, rgba(255,255,255,0.48) 32%, rgba(255,255,255,0.06) 52%, rgba(255,255,255,0.34) 72%, rgba(0,0,0,0.32) 100%)',
    };
  }

  if (finish === 'fluo') {
    return {
      backgroundColor: colorHex,
      boxShadow: `0 0 12px ${colorHex}80`,
    };
  }

  if (finish === 'translucido') {
    return {
      backgroundColor: `${colorHex}99`,
      backgroundImage:
        'repeating-conic-gradient(rgba(148,163,184,0.28) 0% 25%, transparent 0% 50%)',
      backgroundSize: '8px 8px',
    };
  }

  if (finish === 'mate') {
    return {
      backgroundColor: colorHex,
      filter: 'saturate(0.88)',
    };
  }

  // simple
  return {
    backgroundColor: colorHex,
    backgroundImage:
      'radial-gradient(circle at 30% 28%, rgba(255,255,255,0.24) 0%, rgba(255,255,255,0) 58%)',
  };
}

export function FilamentSwatch({
  colorHex,
  secondaryColorHex,
  finish = 'simple',
  size = 'md',
  className = '',
}: FilamentSwatchProps) {
  const isSilkDual = finish === 'bicolor' && Boolean(secondaryColorHex);

  return (
    <span
      className={`relative inline-flex shrink-0 rounded-full border border-black/15 dark:border-white/20 shadow-xs overflow-hidden ${SIZE_MAP[size]} ${className}`}
      style={buildSwatchStyle(colorHex, finish, secondaryColorHex)}
      aria-hidden="true"
    >
      {isSilkDual && (
        <span
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(135deg, rgba(255,255,255,0.28) 0%, rgba(255,255,255,0) 45%, rgba(255,255,255,0.2) 75%, rgba(0,0,0,0.18) 100%)',
          }}
        />
      )}
    </span>
  );
}
