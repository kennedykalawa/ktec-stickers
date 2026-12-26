function svgToDataUrl(svg) {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

const SPRAY_CAN_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <rect x="64" y="66" width="72" height="106" rx="14" fill="#facc15" stroke="#0f172a" stroke-width="7"/>
  <path d="M72 66 C72 44 128 44 128 66 Z" fill="#e2e8f0" stroke="#0f172a" stroke-width="7"/>
  <rect x="88" y="30" width="24" height="18" rx="4" fill="#ef4444" stroke="#0f172a" stroke-width="6"/>
  <circle cx="100" cy="118" r="22" fill="#ec4899" stroke="#0f172a" stroke-width="6"/>
  <path d="M126 36 L152 24 M130 44 L162 44 M126 52 L154 64" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>
</svg>`);

const CASSETTE_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <rect x="24" y="48" width="152" height="104" rx="14" fill="#1e1b4b" stroke="#f472b6" stroke-width="7"/>
  <rect x="38" y="64" width="124" height="50" rx="8" fill="#fef3c7"/>
  <circle cx="72" cy="89" r="14" fill="#0f172a" stroke="#f472b6" stroke-width="4"/>
  <circle cx="128" cy="89" r="14" fill="#0f172a" stroke="#f472b6" stroke-width="4"/>
  <rect x="88" y="82" width="24" height="14" rx="3" fill="#0f172a"/>
  <polygon points="48,152 62,126 138,126 152,152" fill="#334155"/>
</svg>`);

const ROCKET_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <path d="M100 22 C130 50 138 96 128 134 L72 134 C62 96 70 50 100 22 Z" fill="#f8fafc" stroke="#0f172a" stroke-width="7"/>
  <circle cx="100" cy="82" r="16" fill="#38bdf8" stroke="#0f172a" stroke-width="6"/>
  <path d="M72 110 L46 138 L72 134 Z" fill="#ef4444" stroke="#0f172a" stroke-width="6"/>
  <path d="M128 110 L154 138 L128 134 Z" fill="#ef4444" stroke="#0f172a" stroke-width="6"/>
  <path d="M84 138 L100 178 L116 138 Z" fill="#f59e0b" stroke="#0f172a" stroke-width="5"/>
</svg>`);

const COFFEE_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <path d="M52 72 L136 72 L126 156 C125 164 118 170 110 170 L78 170 C70 170 63 164 62 156 Z" fill="#fef3c7" stroke="#451a03" stroke-width="7"/>
  <path d="M136 86 C162 86 162 126 132 126" fill="none" stroke="#451a03" stroke-width="7" stroke-linecap="round"/>
  <path d="M56 96 L132 96 L128 132 L60 132 Z" fill="#d97706"/>
  <path d="M76 48 Q84 34 76 22 M96 48 Q104 34 96 22 M116 48 Q124 34 116 22" fill="none" stroke="#f59e0b" stroke-width="6" stroke-linecap="round"/>
</svg>`);

const SUN_AESTHETIC_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <circle cx="100" cy="94" r="38" fill="#fbbf24" stroke="#0f172a" stroke-width="6"/>
  <path d="M100 32 L100 46 M100 142 L100 156 M38 94 L52 94 M148 94 L162 94 M56 50 L66 60 M134 128 L144 138 M144 50 L134 60 M66 128 L56 138" stroke="#f59e0b" stroke-width="7" stroke-linecap="round"/>
  <path d="M44 134 C44 118 68 112 78 122 C86 106 116 106 124 122 C136 114 158 120 158 136 C158 150 144 156 128 156 L68 156 C52 156 44 148 44 134 Z" fill="#ffffff" stroke="#0f172a" stroke-width="6"/>
</svg>`);

const CROWN_GRAFFITI_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
  <path d="M32 142 L26 62 L68 98 L100 42 L132 98 L174 62 L168 142 Z" fill="#facc15" stroke="#0f172a" stroke-width="8" stroke-linejoin="round"/>
  <rect x="34" y="144" width="132" height="18" rx="6" fill="#ec4899" stroke="#0f172a" stroke-width="7"/>
  <circle cx="26" cy="56" r="9" fill="#38bdf8" stroke="#0f172a" stroke-width="5"/>
  <circle cx="100" cy="36" r="10" fill="#ec4899" stroke="#0f172a" stroke-width="5"/>
  <circle cx="174" cy="56" r="9" fill="#38bdf8" stroke="#0f172a" stroke-width="5"/>
</svg>`);

export const SAMPLE_STICKERS = [
  // Graffiti / Streetwear
  {
    id: 'graf-spray',
    category: 'Graffiti',
    label: 'SPRAY CAN',
    imageUrl: SPRAY_CAN_SVG,
    design: {
      shape: 'circle',
      bgType: 'gradient',
      bgColor: '#0f172a',
      bgColor2: '#be185d',
      borderWidth: 10,
      borderColor: '#facc15',
      text: 'STREET\nART',
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 28,
      textColor: '#ffffff',
      textOutlineWidth: 6,
      textOutlineColor: '#0f172a',
      textRotation: -8,
      textOffsetY: 56,
    },
  },
  {
    id: 'graf-crown',
    category: 'Graffiti',
    label: 'KING CROWN',
    imageUrl: CROWN_GRAFFITI_SVG,
    design: {
      shape: 'rounded',
      bgType: 'gradient',
      bgColor: '#4c1d95',
      bgColor2: '#db2777',
      borderWidth: 10,
      borderColor: '#ffffff',
      text: 'NAIROBI\n001',
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 28,
      textColor: '#fde047',
      textOutlineWidth: 6,
      textOutlineColor: '#0f172a',
      textRotation: -4,
      textOffsetY: 58,
    },
  },
  {
    id: 'graf-wild',
    category: 'Graffiti',
    label: 'STAY WILD',
    design: {
      shape: 'rounded',
      bgType: 'gradient',
      bgColor: '#dc2626',
      bgColor2: '#f59e0b',
      borderWidth: 10,
      borderColor: '#0f172a',
      text: 'STAY\nWILD!',
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 42,
      textColor: '#ffffff',
      textOutlineWidth: 8,
      textOutlineColor: '#0f172a',
      textRotation: -10,
      textOffsetY: 0,
    },
  },
  {
    id: 'graf-drip',
    category: 'Graffiti',
    label: 'NO LIMITS',
    design: {
      shape: 'circle',
      bgType: 'solid',
      bgColor: '#0f172a',
      bgColor2: '#0f172a',
      borderWidth: 10,
      borderColor: '#22c55e',
      text: 'NO\nLIMITS',
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 38,
      textColor: '#4ade80',
      textOutlineWidth: 6,
      textOutlineColor: '#052e16',
      textRotation: -6,
      textOffsetY: 0,
    },
  },

  // Aesthetic / Pinterest-style
  {
    id: 'aes-cassette',
    category: 'Aesthetic',
    label: 'RETRO TAPE',
    imageUrl: CASSETTE_SVG,
    design: {
      shape: 'rounded',
      bgType: 'gradient',
      bgColor: '#312e81',
      bgColor2: '#ec4899',
      borderWidth: 9,
      borderColor: '#ffffff',
      text: '90s\nVIBES',
      fontFamily: "'DM Mono', monospace",
      fontSize: 26,
      textColor: '#fef3c7',
      textOutlineWidth: 4,
      textOutlineColor: '#1e1b4b',
      textRotation: 0,
      textOffsetY: 60,
    },
  },
  {
    id: 'aes-sun',
    category: 'Aesthetic',
    label: 'GOLDEN HOUR',
    imageUrl: SUN_AESTHETIC_SVG,
    design: {
      shape: 'circle',
      bgType: 'gradient',
      bgColor: '#38bdf8',
      bgColor2: '#f472b6',
      borderWidth: 10,
      borderColor: '#ffffff',
      text: 'GOLDEN\nHOUR',
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 26,
      textColor: '#ffffff',
      textOutlineWidth: 5,
      textOutlineColor: '#0f172a',
      textRotation: 0,
      textOffsetY: 62,
    },
  },
  {
    id: 'aes-coffee',
    category: 'Aesthetic',
    label: 'COFFEE CLUB',
    imageUrl: COFFEE_SVG,
    design: {
      shape: 'circle',
      bgType: 'solid',
      bgColor: '#fffbeb',
      bgColor2: '#fffbeb',
      borderWidth: 10,
      borderColor: '#78350f',
      text: 'COFFEE\nCLUB',
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 26,
      textColor: '#451a03',
      textOutlineWidth: 0,
      textOutlineColor: '#ffffff',
      textRotation: 0,
      textOffsetY: 62,
    },
  },
  {
    id: 'aes-main',
    category: 'Aesthetic',
    label: 'MAIN ENERGY',
    design: {
      shape: 'rounded',
      bgType: 'gradient',
      bgColor: '#fbcfe8',
      bgColor2: '#ddd6fe',
      borderWidth: 10,
      borderColor: '#ffffff',
      text: 'MAIN\nCHARACTER\nENERGY',
      fontFamily: "Georgia, serif",
      fontSize: 28,
      textColor: '#4c1d95',
      textOutlineWidth: 0,
      textOutlineColor: '#ffffff',
      textRotation: 0,
      textOffsetY: 0,
    },
  },

  // Techie
  {
    id: 'tech-rocket',
    category: 'Techie',
    label: 'SHIP IT!',
    imageUrl: ROCKET_SVG,
    design: {
      shape: 'circle',
      bgType: 'gradient',
      bgColor: '#0f172a',
      bgColor2: '#1d4ed8',
      borderWidth: 10,
      borderColor: '#38bdf8',
      text: 'SHIP IT\nTO PROD',
      fontFamily: "'DM Mono', monospace",
      fontSize: 24,
      textColor: '#fde047',
      textOutlineWidth: 5,
      textOutlineColor: '#0f172a',
      textRotation: 0,
      textOffsetY: 62,
    },
  },
  {
    id: 'tech-code',
    category: 'Techie',
    label: '</> CODE',
    design: {
      shape: 'rounded',
      bgType: 'gradient',
      bgColor: '#0f172a',
      bgColor2: '#1e3a8a',
      borderWidth: 8,
      borderColor: '#38bdf8',
      text: '</>\nEAT. SLEEP.\nCODE.',
      fontFamily: "'DM Mono', monospace",
      fontSize: 30,
      textColor: '#38bdf8',
      textOutlineWidth: 0,
      textOutlineColor: '#0f172a',
      textRotation: 0,
      textOffsetY: 0,
    },
  },
  {
    id: 'tech-linux',
    category: 'Techie',
    label: 'SUDO ROOT',
    design: {
      shape: 'rounded',
      bgType: 'solid',
      bgColor: '#111827',
      bgColor2: '#111827',
      borderWidth: 8,
      borderColor: '#22c55e',
      text: '$ sudo\nrm -rf\nbugs/',
      fontFamily: "'DM Mono', monospace",
      fontSize: 30,
      textColor: '#4ade80',
      textOutlineWidth: 0,
      textOutlineColor: '#000000',
      textRotation: 0,
      textOffsetY: 0,
    },
  },
  {
    id: 'tech-404',
    category: 'Techie',
    label: '404 SLEEP',
    design: {
      shape: 'circle',
      bgType: 'gradient',
      bgColor: '#312e81',
      bgColor2: '#7c3aed',
      borderWidth: 10,
      borderColor: '#ffffff',
      text: 'ERROR 404\nSLEEP NOT\nFOUND',
      fontFamily: "'DM Mono', monospace",
      fontSize: 26,
      textColor: '#fde047',
      textOutlineWidth: 4,
      textOutlineColor: '#1e1b4b',
      textRotation: -4,
      textOffsetY: 0,
    },
  },

  // Normal
  {
    id: 'norm-kenya',
    category: 'Normal',
    label: 'KENYA 254',
    design: {
      shape: 'rounded',
      bgType: 'gradient',
      bgColor: '#000000',
      bgColor2: '#166534',
      borderWidth: 8,
      borderColor: '#dc2626',
      text: 'MADE IN\nKENYA\n254',
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 32,
      textColor: '#ffffff',
      textOutlineWidth: 4,
      textOutlineColor: '#000000',
      textRotation: 0,
      textOffsetY: 0,
    },
  },
  {
    id: 'norm-thanks',
    category: 'Normal',
    label: 'THANK YOU',
    design: {
      shape: 'rounded',
      bgType: 'gradient',
      bgColor: '#0d9488',
      bgColor2: '#2563eb',
      borderWidth: 8,
      borderColor: '#ffffff',
      text: 'THANK\nYOU!',
      fontFamily: "'DM Sans', sans-serif",
      fontSize: 38,
      textColor: '#ffffff',
      textOutlineWidth: 4,
      textOutlineColor: '#134e4a',
      textRotation: 0,
      textOffsetY: 0,
    },
  },
];
