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
