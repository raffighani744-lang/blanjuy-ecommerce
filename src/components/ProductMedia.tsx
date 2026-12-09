import React, { useState } from 'react';
import { Package } from 'lucide-react';

interface ProductMediaProps {
  imageUrl?: string;
  visualKey?: string;
  name: string;
  className?: string;
}

const SVG_PRESETS: Record<
  string,
  { accent: string; bg: string; label: string; render: (accent: string) => React.ReactNode }
> = {
  'svg:speaker': {
    accent: '#2563EB',
    bg: 'from-zinc-100 via-stone-100 to-zinc-200',
    label: 'HI-FI AUDIO',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="65" y="34" width="110" height="112" rx="18" fill="#18181B" />
        <rect x="74" y="43" width="92" height="94" rx="12" fill="#27272A" />
        <circle cx="120" cy="95" r="32" fill="#09090B" stroke="#3F3F46" strokeWidth="3" />
        <circle cx="120" cy="95" r="14" fill="#18181B" stroke={accent} strokeWidth="2.5" />
        <circle cx="120" cy="57" r="7" fill={accent} />
      </svg>
    ),
  },
  'svg:keyboard': {
    accent: '#2563EB',
    bg: 'from-zinc-100 via-slate-100 to-zinc-200',
    label: '75% MECHANICAL',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-sm" aria-hidden="true">
        <rect x="28" y="54" width="184" height="72" rx="10" fill="#18181B" />
        <rect x="36" y="62" width="168" height="56" rx="6" fill="#27272A" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
          <rect key={`r1-${c}`} x={42 + c * 20} y="68" width="16" height="12" rx="2.5" fill={c === 0 ? accent : '#F4F4F5'} />
        ))}
        {[0, 1, 2, 3, 4, 5, 6, 7].map((c) => (
          <rect key={`r2-${c}`} x={42 + c * 20} y="84" width="16" height="12" rx="2.5" fill="#E4E4E7" />
        ))}
        <rect x="42" y="100" width="24" height="12" rx="2.5" fill="#D4D4D8" />
        <rect x="70" y="100" width="84" height="12" rx="2.5" fill="#F4F4F5" />
        <rect x="158" y="100" width="40" height="12" rx="2.5" fill={accent} />
      </svg>
    ),
  },
  'svg:charger': {
    accent: '#2563EB',
    bg: 'from-slate-100 via-zinc-50 to-slate-200',
    label: '100W GAN PD',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="74" y="38" width="92" height="104" rx="16" fill="#18181B" />
        <rect x="82" y="46" width="76" height="88" rx="12" fill="#27272A" />
        <rect x="98" y="64" width="44" height="10" rx="5" fill="#09090B" stroke={accent} strokeWidth="1.5" />
        <rect x="98" y="82" width="44" height="10" rx="5" fill="#09090B" stroke="#52525B" strokeWidth="1.5" />
        <rect x="98" y="100" width="44" height="10" rx="5" fill="#09090B" stroke="#52525B" strokeWidth="1.5" />
        <circle cx="120" cy="122" r="3" fill={accent} />
      </svg>
    ),
  },
  'svg:bag': {
    accent: '#2563EB',
    bg: 'from-stone-100 via-zinc-100 to-stone-200',
    label: 'FULL-GRAIN LEATHER',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <path d="M72 64 C72 34, 168 34, 168 64" fill="none" stroke="#27272A" strokeWidth="6" strokeLinecap="round" />
        <rect x="56" y="60" width="128" height="84" rx="14" fill="#18181B" />
        <path d="M56 76 C56 66, 64 60, 74 60 L166 60 C176 60, 184 66, 184 76 L184 96 L56 96 Z" fill="#27272A" />
        <rect x="112" y="88" width="16" height="22" rx="4" fill={accent} />
      </svg>
    ),
  },
  'svg:tshirt': {
    accent: '#2563EB',
    bg: 'from-zinc-100 via-neutral-100 to-zinc-200',
    label: '280 GSM SUPIMA',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <path
          d="M84 40 L102 40 C106 50, 134 50, 138 40 L156 40 L188 64 L172 90 L158 80 L158 144 L82 144 L82 80 L68 90 L52 64 Z"
          fill="#18181B"
        />
        <path d="M102 40 C106 52, 134 52, 138 40" fill="none" stroke={accent} strokeWidth="3" />
      </svg>
    ),
  },
  'svg:trousers': {
    accent: '#2563EB',
    bg: 'from-stone-100 via-zinc-100 to-stone-200',
    label: 'RELAXED TAPERED',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <path d="M80 34 L160 34 L166 148 L134 148 L120 82 L106 148 L74 148 Z" fill="#18181B" />
        <rect x="80" y="34" width="80" height="10" fill="#27272A" />
        <rect x="116" y="34" width="8" height="10" fill={accent} />
      </svg>
    ),
  },
  'svg:cream': {
    accent: '#2563EB',
    bg: 'from-stone-100 via-amber-50/40 to-stone-200',
    label: 'BARRIER GEL CREAM',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="74" y="68" width="92" height="72" rx="14" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="2" />
        <rect x="78" y="48" width="84" height="24" rx="6" fill="#18181B" />
        <rect x="92" y="88" width="56" height="30" rx="4" fill="#F4F4F5" />
        <rect x="102" y="98" width="36" height="4" rx="2" fill={accent} />
        <rect x="108" y="106" width="24" height="3" rx="1.5" fill="#71717A" />
      </svg>
    ),
  },
  'svg:sunscreen': {
    accent: '#2563EB',
    bg: 'from-sky-50 via-zinc-50 to-slate-200',
    label: 'SPF 50+ PA++++',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="92" y="36" width="56" height="24" rx="6" fill="#18181B" />
        <rect x="82" y="56" width="76" height="88" rx="16" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="2" />
        <circle cx="120" cy="96" r="18" fill={accent} opacity="0.14" />
        <circle cx="120" cy="96" r="10" fill={accent} />
        <rect x="98" y="122" width="44" height="4" rx="2" fill="#18181B" />
      </svg>
    ),
  },
  'svg:liptint': {
    accent: '#2563EB',
    bg: 'from-rose-50/50 via-stone-50 to-stone-200',
    label: 'BOTANICAL TINT',
    render: () => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="102" y="34" width="36" height="48" rx="6" fill="#18181B" />
        <rect x="100" y="80" width="40" height="64" rx="10" fill="#BE123C" />
        <rect x="106" y="88" width="8" height="48" rx="4" fill="#FDA4AF" opacity="0.4" />
      </svg>
    ),
  },
  'svg:carafe': {
    accent: '#2563EB',
    bg: 'from-stone-100 via-neutral-50 to-stone-200',
    label: 'POUR-OVER SET',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <polygon points="84,42 156,42 134,82 106,82" fill="#FFFFFF" stroke="#18181B" strokeWidth="2.5" />
        <path d="M96 84 L144 84 L158 138 C158 144, 152 148, 146 148 L94 148 C88 148, 82 144, 82 138 Z" fill="#F4F4F5" stroke="#18181B" strokeWidth="2.5" />
        <path d="M88 118 L152 118 L156 138 C156 142, 152 146, 146 146 L94 146 C88 146, 84 142, 84 138 Z" fill="#27272A" />
        <circle cx="120" cy="62" r="4" fill={accent} />
      </svg>
    ),
  },
  'svg:lamp': {
    accent: '#2563EB',
    bg: 'from-zinc-100 via-stone-100 to-zinc-200',
    label: 'CORDLESS LED',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <polygon points="74,56 166,56 150,36 90,36" fill="#18181B" />
        <rect x="82" y="56" width="76" height="6" rx="3" fill={accent} opacity="0.85" />
        <rect x="116" y="56" width="8" height="82" fill="#27272A" />
        <rect x="88" y="136" width="64" height="10" rx="5" fill="#18181B" />
      </svg>
    ),
  },
  'svg:purifier': {
    accent: '#2563EB',
    bg: 'from-slate-100 via-white to-slate-200',
    label: 'TRUE HEPA-13',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="82" y="34" width="76" height="114" rx="18" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="2.5" />
        <circle cx="120" cy="60" r="14" fill="#18181B" />
        <circle cx="120" cy="60" r="6" fill={accent} />
        <line x1="96" y1="92" x2="144" y2="92" stroke="#D4D4D8" strokeWidth="3" strokeLinecap="round" />
        <line x1="96" y1="104" x2="144" y2="104" stroke="#D4D4D8" strokeWidth="3" strokeLinecap="round" />
        <line x1="96" y1="116" x2="144" y2="116" stroke="#D4D4D8" strokeWidth="3" strokeLinecap="round" />
        <line x1="96" y1="128" x2="144" y2="128" stroke="#D4D4D8" strokeWidth="3" strokeLinecap="round" />
      </svg>
    ),
  },
  'svg:wallet': {
    accent: '#2563EB',
    bg: 'from-stone-100 via-zinc-100 to-stone-200',
    label: 'RFID BLOCKING',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="58" y="50" width="124" height="82" rx="12" fill="#18181B" />
        <rect x="66" y="58" width="108" height="66" rx="8" fill="#27272A" />
        <rect x="142" y="78" width="32" height="24" rx="4" fill={accent} />
        <circle cx="154" cy="90" r="3" fill="#FFFFFF" />
      </svg>
    ),
  },
  'svg:sunglasses': {
    accent: '#2563EB',
    bg: 'from-zinc-100 via-slate-50 to-zinc-200',
    label: 'POLARIZED UV400',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="44" y="68" width="66" height="44" rx="14" fill="#18181B" />
        <rect x="130" y="68" width="66" height="44" rx="14" fill="#18181B" />
        <path d="M110 82 Q120 74 130 82" fill="none" stroke="#18181B" strokeWidth="6" strokeLinecap="round" />
        <rect x="52" y="75" width="50" height="30" rx="9" fill="#27272A" stroke={accent} strokeWidth="1.5" />
        <rect x="138" y="75" width="50" height="30" rx="9" fill="#27272A" stroke={accent} strokeWidth="1.5" />
      </svg>
    ),
  },
  'svg:sleeve': {
    accent: '#2563EB',
    bg: 'from-slate-100 via-zinc-100 to-slate-200',
    label: '14" BALLISTIC',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="40" y="48" width="160" height="86" rx="12" fill="#18181B" />
        <polygon points="40,48 200,48 188,82 52,82" fill="#27272A" />
        <rect x="108" y="76" width="24" height="10" rx="3" fill={accent} />
      </svg>
    ),
  },
  'svg:tumbler': {
    accent: '#2563EB',
    bg: 'from-slate-100 via-blue-50/40 to-zinc-200',
    label: 'VACUUM INSULATED',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="96" y="30" width="48" height="18" rx="4" fill="#A1A1AA" />
        <rect x="86" y="48" width="68" height="98" rx="14" fill={accent} />
        <rect x="94" y="64" width="10" height="68" rx="5" fill="#FFFFFF" opacity="0.22" />
      </svg>
    ),
  },
  'svg:smartwatch': {
    accent: '#2563EB',
    bg: 'from-zinc-100 via-slate-100 to-zinc-200',
    label: 'TITANIUM GPS',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="102" y="24" width="36" height="132" rx="8" fill="#52525B" />
        <rect x="86" y="50" width="68" height="80" rx="18" fill="#18181B" stroke="#D4D4D8" strokeWidth="3" />
        <rect x="94" y="58" width="52" height="64" rx="12" fill="#09090B" />
        <circle cx="120" cy="90" r="16" fill="none" stroke={accent} strokeWidth="3" />
        <path d="M120 78 L120 90 L129 95" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    ),
  },
  'svg:organizer': {
    accent: '#2563EB',
    bg: 'from-stone-100 via-zinc-100 to-stone-200',
    label: 'MODULAR TRAVEL',
    render: (accent) => (
      <svg viewBox="0 0 240 180" className="w-3/4 h-3/4 drop-shadow-sm" aria-hidden="true">
        <rect x="52" y="46" width="136" height="88" rx="16" fill="#18181B" />
        <line x1="52" y1="88" x2="188" y2="88" stroke="#3F3F46" strokeWidth="3" />
        <rect x="108" y="83" width="24" height="10" rx="3" fill={accent} />
      </svg>
    ),
  },
};

export const ProductMedia: React.FC<ProductMediaProps> = ({
  imageUrl,
  visualKey,
  name,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const shouldShowPhoto = Boolean(imageUrl && !imgFailed && (!visualKey || visualKey.startsWith('photo:') || imageUrl.startsWith('data:') || imageUrl.startsWith('/src/') || imageUrl.startsWith('http')));

  if (shouldShowPhoto && imageUrl) {
    return (
      <div className={`relative w-full h-full bg-zinc-100 overflow-hidden ${className}`}>
        <img
          src={imageUrl}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  const preset = visualKey ? SVG_PRESETS[visualKey] : undefined;

  if (preset) {
    return (
      <div
        className={`relative w-full h-full bg-gradient-to-br ${preset.bg} flex flex-col items-center justify-center p-4 overflow-hidden ${className}`}
      >
        {preset.render(preset.accent)}
        <span className="mt-1 text-[10px] font-mono tracking-widest text-zinc-500 uppercase">
          {preset.label}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full bg-gradient-to-br from-zinc-100 to-zinc-200 flex flex-col items-center justify-center p-4 text-zinc-500 ${className}`}
    >
      <Package className="w-10 h-10 mb-2 text-zinc-400" />
      <span className="text-xs font-medium text-center text-zinc-600 line-clamp-2 px-2">
        {name}
      </span>
    </div>
  );
};
