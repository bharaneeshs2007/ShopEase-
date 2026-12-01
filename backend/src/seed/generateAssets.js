import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsRoot = path.resolve(__dirname, '../../uploads');

function createSvgWrapper({ bg1, bg2, accent, shapeMarkup, label }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="46%" r="42%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.18"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="18" stdDeviation="16" flood-color="#0f172a" flood-opacity="0.14"/>
    </filter>
  </defs>
  <rect width="600" height="600" fill="url(#bgGrad)"/>
  <circle cx="300" cy="276" r="210" fill="url(#glow)"/>
  <ellipse cx="300" cy="468" rx="135" ry="18" fill="#0f172a" opacity="0.08"/>
  <g filter="url(#softShadow)">
    ${shapeMarkup}
  </g>
  <text x="300" y="544" text-anchor="middle" font-family="Inter, system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" letter-spacing="2.2" fill="#64748b">${label}</text>
</svg>`;
}

const PRODUCT_ARTWORK = {
  'seed-headphones': {
    bg1: '#F8FAFC',
    bg2: '#EEF2FF',
    accent: '#4F46E5',
    label: 'STUDIO AUDIO',
    shapeMarkup: `
      <path d="M180 285 C180 175 420 175 420 285" fill="none" stroke="#1E293B" stroke-width="24" stroke-linecap="round"/>
      <path d="M196 278 C196 194 404 194 404 278" fill="none" stroke="#4F46E5" stroke-width="8" stroke-linecap="round" opacity="0.7"/>
      <rect x="148" y="268" width="52" height="118" rx="26" fill="#0F172A"/>
      <rect x="160" y="284" width="28" height="86" rx="14" fill="#334155"/>
      <rect x="400" y="268" width="52" height="118" rx="26" fill="#0F172A"/>
      <rect x="412" y="284" width="28" height="86" rx="14" fill="#334155"/>
      <circle cx="174" cy="327" r="7" fill="#6366F1"/>
      <circle cx="426" cy="327" r="7" fill="#6366F1"/>
    `,
  },
  'seed-smartwatch': {
    bg1: '#F8FAFC',
    bg2: '#ECFEFF',
    accent: '#0EA5E9',
    label: 'WEARABLE TECH',
    shapeMarkup: `
      <rect x="252" y="105" width="96" height="90" rx="18" fill="#1E293B"/>
      <rect x="252" y="375" width="96" height="90" rx="18" fill="#1E293B"/>
      <rect x="210" y="175" width="180" height="220" rx="44" fill="#0F172A" stroke="#CBD5E1" stroke-width="6"/>
      <rect x="226" y="191" width="148" height="188" rx="32" fill="#020617"/>
      <circle cx="300" cy="285" r="52" fill="none" stroke="#38BDF8" stroke-width="10" stroke-dasharray="250 75" stroke-linecap="round"/>
      <text x="300" y="294" text-anchor="middle" font-family="Inter, sans-serif" font-size="30" font-weight="700" fill="#F8FAFC">10:09</text>
      <rect x="392" y="242" width="12" height="40" rx="6" fill="#64748B"/>
    `,
  },
  'seed-keyboard': {
    bg1: '#F8FAFC',
    bg2: '#F1F5F9',
    accent: '#6366F1',
    label: 'PRO PERIPHERAL',
    shapeMarkup: `
      <rect x="112" y="210" width="376" height="162" rx="18" fill="#1E293B"/>
      <rect x="128" y="226" width="344" height="130" rx="10" fill="#0F172A"/>
      <g fill="#E2E8F0">
        <rect x="142" y="240" width="28" height="22" rx="4" fill="#4F46E5"/>
        <rect x="176" y="240" width="24" height="22" rx="4"/>
        <rect x="206" y="240" width="24" height="22" rx="4"/>
        <rect x="236" y="240" width="24" height="22" rx="4"/>
        <rect x="266" y="240" width="24" height="22" rx="4"/>
        <rect x="296" y="240" width="24" height="22" rx="4"/>
        <rect x="326" y="240" width="24" height="22" rx="4"/>
        <rect x="356" y="240" width="24" height="22" rx="4"/>
        <rect x="386" y="240" width="24" height="22" rx="4"/>
        <rect x="416" y="240" width="42" height="22" rx="4" fill="#94A3B8"/>
        <rect x="142" y="270" width="38" height="22" rx="4" fill="#94A3B8"/>
        <rect x="186" y="270" width="24" height="22" rx="4"/>
        <rect x="216" y="270" width="24" height="22" rx="4"/>
        <rect x="246" y="270" width="24" height="22" rx="4"/>
        <rect x="276" y="270" width="24" height="22" rx="4"/>
        <rect x="306" y="270" width="24" height="22" rx="4"/>
        <rect x="336" y="270" width="24" height="22" rx="4"/>
        <rect x="366" y="270" width="24" height="22" rx="4"/>
        <rect x="396" y="270" width="62" height="22" rx="4" fill="#4F46E5"/>
        <rect x="142" y="300" width="46" height="22" rx="4" fill="#94A3B8"/>
        <rect x="194" y="300" width="194" height="22" rx="4"/>
        <rect x="394" y="300" width="64" height="22" rx="4" fill="#94A3B8"/>
      </g>
    `,
  },
  'seed-speaker': {
    bg1: '#F8FAFC',
    bg2: '#EEF2FF',
    accent: '#4338CA',
    label: 'PORTABLE SOUND',
    shapeMarkup: `
      <rect x="196" y="138" width="208" height="296" rx="42" fill="#1E293B"/>
      <rect x="212" y="154" width="176" height="264" rx="30" fill="#334155"/>
      <circle cx="300" cy="236" r="46" fill="#0F172A" stroke="#6366F1" stroke-width="5"/>
      <circle cx="300" cy="236" r="18" fill="#4F46E5"/>
      <circle cx="300" cy="346" r="32" fill="#0F172A" stroke="#475569" stroke-width="4"/>
      <circle cx="300" cy="176" r="4" fill="#22C55E"/>
    `,
  },
  'seed-camera': {
    bg1: '#F8FAFC',
    bg2: '#F5F3FF',
    accent: '#7C3AED',
    label: 'OPTICS & CAM',
    shapeMarkup: `
      <rect x="214" y="156" width="110" height="36" rx="10" fill="#334155"/>
      <rect x="136" y="182" width="328" height="214" rx="28" fill="#0F172A"/>
      <rect x="156" y="202" width="288" height="174" rx="18" fill="#1E293B"/>
      <circle cx="306" cy="289" r="72" fill="#334155" stroke="#94A3B8" stroke-width="6"/>
      <circle cx="306" cy="289" r="50" fill="#020617" stroke="#6366F1" stroke-width="4"/>
      <circle cx="290" cy="272" r="14" fill="#818CF8" opacity="0.45"/>
      <circle cx="408" cy="222" r="10" fill="#EF4444"/>
    `,
  },
  'seed-mouse': {
    bg1: '#F8FAFC',
    bg2: '#ECFEFF',
    accent: '#0284C7',
    label: 'PRECISION MOUSE',
    shapeMarkup: `
      <path d="M235 160 C235 120 365 120 365 160 L376 340 C376 420 224 420 224 340 Z" fill="#0F172A"/>
      <line x1="300" y1="130" x2="300" y2="245" stroke="#334155" stroke-width="3"/>
      <rect x="292" y="172" width="16" height="44" rx="8" fill="#38BDF8"/>
      <path d="M242 252 Q300 264 358 252" fill="none" stroke="#1E293B" stroke-width="3"/>
    `,
  },
  'seed-backpack': {
    bg1: '#F8FAFC',
    bg2: '#FEF3C7',
    accent: '#D97706',
    label: 'EVERYDAY CARRY',
    shapeMarkup: `
      <path d="M250 150 C250 118 350 118 350 150" fill="none" stroke="#334155" stroke-width="14" stroke-linecap="round"/>
      <rect x="180" y="150" width="240" height="284" rx="46" fill="#1E293B"/>
      <rect x="206" y="266" width="188" height="128" rx="22" fill="#334155"/>
      <rect x="234" y="294" width="132" height="8" rx="4" fill="#F59E0B"/>
      <rect x="268" y="188" width="64" height="22" rx="11" fill="#F59E0B"/>
    `,
  },
  'seed-sneakers': {
    bg1: '#F8FAFC',
    bg2: '#FFE4E6',
    accent: '#E11D48',
    label: 'FOOTWEAR',
    shapeMarkup: `
      <path d="M134 328 L178 214 L254 246 L316 218 L428 294 C456 312 464 344 438 354 L144 354 C126 354 126 340 134 328 Z" fill="#0F172A"/>
      <path d="M132 346 L450 346 C458 360 452 374 430 374 L146 374 C128 374 126 358 132 346 Z" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="3"/>
      <path d="M236 286 L342 252" stroke="#F43F5E" stroke-width="12" stroke-linecap="round"/>
      <path d="M248 310 L358 278" stroke="#FB7185" stroke-width="8" stroke-linecap="round"/>
    `,
  },
  'seed-overshirt': {
    bg1: '#F8FAFC',
    bg2: '#F0FDF4',
    accent: '#059669',
    label: 'MENSWEAR',
    shapeMarkup: `
      <path d="M220 144 L132 198 L160 278 L202 256 L202 426 L398 426 L398 256 L440 278 L468 198 L380 144 L336 168 C312 182 288 182 264 168 Z" fill="#334155"/>
      <line x1="300" y1="176" x2="300" y2="426" stroke="#1E293B" stroke-width="4"/>
      <rect x="224" y="232" width="52" height="58" rx="6" fill="#475569"/>
      <rect x="324" y="232" width="52" height="58" rx="6" fill="#475569"/>
      <circle cx="300" cy="214" r="4" fill="#CBD5E1"/>
      <circle cx="300" cy="264" r="4" fill="#CBD5E1"/>
      <circle cx="300" cy="314" r="4" fill="#CBD5E1"/>
    `,
  },
  'seed-sunglasses': {
    bg1: '#F8FAFC',
    bg2: '#FEF9C3',
    accent: '#CA8A04',
    label: 'EYEWEAR',
    shapeMarkup: `
      <rect x="128" y="228" width="144" height="106" rx="34" fill="#0F172A"/>
      <rect x="328" y="228" width="144" height="106" rx="34" fill="#0F172A"/>
      <rect x="142" y="242" width="116" height="78" rx="24" fill="#1E293B"/>
      <rect x="342" y="242" width="116" height="78" rx="24" fill="#1E293B"/>
      <path d="M272 266 Q300 248 328 266" fill="none" stroke="#F59E0B" stroke-width="10" stroke-linecap="round"/>
      <line x1="158" y1="262" x2="210" y2="302" stroke="#FDE68A" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
      <line x1="358" y1="262" x2="410" y2="302" stroke="#FDE68A" stroke-width="5" stroke-linecap="round" opacity="0.5"/>
    `,
  },
  'seed-coffeemaker': {
    bg1: '#F8FAFC',
    bg2: '#FFF7ED',
    accent: '#EA580C',
    label: 'HOME BREW',
    shapeMarkup: `
      <path d="M210 174 L390 174 L344 268 L256 268 Z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="5"/>
      <path d="M256 268 L344 268 L376 418 C380 432 368 442 354 442 L246 442 C232 442 220 432 224 418 Z" fill="#E2E8F0" opacity="0.88"/>
      <path d="M244 352 L356 352 L368 424 L232 424 Z" fill="#78350F"/>
      <rect x="242" y="260" width="116" height="22" rx="11" fill="#C2410C"/>
    `,
  },
  'seed-lamp': {
    bg1: '#F8FAFC',
    bg2: '#FEFCE8',
    accent: '#EAB308',
    label: 'WORKSPACE',
    shapeMarkup: `
      <rect x="210" y="408" width="180" height="24" rx="12" fill="#1E293B"/>
      <path d="M288 408 L234 264 L348 164" fill="none" stroke="#334155" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M312 146 L418 198 L392 246 L290 194 Z" fill="#0F172A"/>
      <ellipse cx="348" cy="236" rx="46" ry="14" fill="#FDE047" opacity="0.85"/>
    `,
  },
  'seed-tumbler': {
    bg1: '#F8FAFC',
    bg2: '#ECFDF5',
    accent: '#10B981',
    label: 'HYDRATION',
    shapeMarkup: `
      <rect x="242" y="128" width="116" height="34" rx="10" fill="#0F172A"/>
      <path d="M226 164 L374 164 L356 424 C354 438 342 446 328 446 L272 446 C258 446 246 438 244 424 Z" fill="#059669"/>
      <rect x="224" y="164" width="152" height="20" rx="6" fill="#CBD5E1"/>
      <circle cx="300" cy="304" r="24" fill="#FFFFFF" opacity="0.22"/>
    `,
  },
  'seed-serum': {
    bg1: '#F8FAFC',
    bg2: '#FDF2F8',
    accent: '#DB2777',
    label: 'SKINCARE LAB',
    shapeMarkup: `
      <rect x="284" y="126" width="32" height="58" rx="14" fill="#1E293B"/>
      <rect x="266" y="176" width="68" height="26" rx="8" fill="#CBD5E1"/>
      <rect x="228" y="202" width="144" height="226" rx="34" fill="#FBCFE8" stroke="#F472B6" stroke-width="4"/>
      <rect x="248" y="252" width="104" height="122" rx="14" fill="#FFFFFF"/>
      <line x1="270" y1="290" x2="330" y2="290" stroke="#DB2777" stroke-width="6" stroke-linecap="round"/>
      <line x1="278" y1="316" x2="322" y2="316" stroke="#94A3B8" stroke-width="4" stroke-linecap="round"/>
    `,
  },
  'seed-yogamat': {
    bg1: '#F8FAFC',
    bg2: '#F0FDFA',
    accent: '#0D9488',
    label: 'FITNESS STUDIO',
    shapeMarkup: `
      <rect x="150" y="210" width="300" height="156" rx="78" fill="#0F766E"/>
      <ellipse cx="406" cy="288" rx="44" ry="78" fill="#14B8A6"/>
      <ellipse cx="406" cy="288" rx="22" ry="40" fill="#115E59"/>
      <rect x="234" y="204" width="18" height="168" rx="6" fill="#0F172A"/>
      <rect x="312" y="204" width="18" height="168" rx="6" fill="#0F172A"/>
    `,
  },
  'seed-wallet': {
    bg1: '#F8FAFC',
    bg2: '#FEF3C7',
    accent: '#92400E',
    label: 'LEATHER GOODS',
    shapeMarkup: `
      <rect x="160" y="196" width="280" height="196" rx="24" fill="#78350F"/>
      <rect x="176" y="212" width="248" height="164" rx="16" fill="#92400E" stroke="#B45309" stroke-width="3" stroke-dasharray="10 8"/>
      <rect x="336" y="268" width="114" height="54" rx="14" fill="#451A03"/>
      <circle cx="364" cy="295" r="9" fill="#FBBF24"/>
    `,
  },
  'seed-laptop-silver': {
    bg1: '#F8FAFC',
    bg2: '#EEF2FF',
    accent: '#4F46E5',
    label: 'PRO ULTRABOOK',
    shapeMarkup: `
      <rect x="128" y="142" width="344" height="218" rx="16" fill="#1E293B"/>
      <rect x="142" y="156" width="316" height="190" rx="8" fill="#0F172A"/>
      <rect x="148" y="162" width="304" height="178" rx="6" fill="#3B82F6" opacity="0.88"/>
      <circle cx="300" cy="250" r="64" fill="#60A5FA" opacity="0.45"/>
      <path d="M96 362 L504 362 L486 392 C482 398 474 402 464 402 L136 402 C126 402 118 398 114 392 Z" fill="#CBD5E1"/>
      <rect x="252" y="370" width="96" height="16" rx="4" fill="#94A3B8"/>
    `,
  },
  'seed-phone-midnight': {
    bg1: '#F8FAFC',
    bg2: '#F1F5F9',
    accent: '#4F46E5',
    label: '5G FLAGSHIP',
    shapeMarkup: `
      <rect x="206" y="114" width="188" height="352" rx="34" fill="#0F172A"/>
      <rect x="218" y="126" width="164" height="328" rx="26" fill="#1E293B"/>
      <rect x="234" y="144" width="74" height="74" rx="18" fill="#020617"/>
      <circle cx="255" cy="165" r="13" fill="#334155" stroke="#6366F1" stroke-width="2.5"/>
      <circle cx="255" cy="197" r="13" fill="#334155" stroke="#6366F1" stroke-width="2.5"/>
      <circle cx="286" cy="181" r="13" fill="#334155" stroke="#6366F1" stroke-width="2.5"/>
      <circle cx="286" cy="154" r="5" fill="#FDE68A"/>
    `,
  },
  'seed-phone-titanium': {
    bg1: '#F8FAFC',
    bg2: '#FFF7ED',
    accent: '#EA580C',
    label: 'PRO EDITION',
    shapeMarkup: `
      <rect x="206" y="114" width="188" height="352" rx="34" fill="#EA580C"/>
      <rect x="218" y="126" width="164" height="328" rx="26" fill="#FB923C"/>
      <rect x="228" y="138" width="144" height="76" rx="18" fill="#F97316" stroke="#FED7AA" stroke-width="2"/>
      <circle cx="254" cy="162" r="13" fill="#0F172A"/>
      <circle cx="254" cy="194" r="13" fill="#0F172A"/>
      <circle cx="286" cy="178" r="13" fill="#0F172A"/>
      <circle cx="344" cy="156" r="6" fill="#FFF7ED"/>
    `,
  },
  'seed-tablet': {
    bg1: '#F8FAFC',
    bg2: '#EEF2FF',
    accent: '#4F46E5',
    label: 'CREATOR TABLET',
    shapeMarkup: `
      <rect x="150" y="126" width="300" height="330" rx="24" fill="#1E293B"/>
      <rect x="166" y="142" width="268" height="298" rx="14" fill="#0EA5E9"/>
      <circle cx="300" cy="291" r="76" fill="#6366F1" opacity="0.5"/>
      <rect x="464" y="160" width="12" height="240" rx="6" fill="#475569"/>
    `,
  },
  'seed-monitor': {
    bg1: '#F8FAFC',
    bg2: '#F1F5F9',
    accent: '#0284C7',
    label: '4K DISPLAY',
    shapeMarkup: `
      <rect x="108" y="140" width="384" height="232" rx="14" fill="#0F172A"/>
      <rect x="120" y="152" width="360" height="204" rx="6" fill="#1E293B"/>
      <rect x="126" y="158" width="348" height="192" rx="4" fill="#38BDF8" opacity="0.28"/>
      <rect x="282" y="372" width="36" height="54" fill="#64748B"/>
      <rect x="220" y="422" width="160" height="14" rx="7" fill="#334155"/>
    `,
  },
  'seed-earbuds': {
    bg1: '#F8FAFC',
    bg2: '#EEF2FF',
    accent: '#6366F1',
    label: 'TRUE WIRELESS',
    shapeMarkup: `
      <rect x="206" y="178" width="188" height="218" rx="48" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="5"/>
      <line x1="206" y1="264" x2="394" y2="264" stroke="#E2E8F0" stroke-width="4"/>
      <circle cx="256" cy="232" r="24" fill="#0F172A"/>
      <circle cx="344" cy="232" r="24" fill="#0F172A"/>
      <circle cx="300" cy="316" r="6" fill="#22C55E"/>
    `,
  },
  'seed-charger': {
    bg1: '#F8FAFC',
    bg2: '#ECFEFF',
    accent: '#0EA5E9',
    label: 'GAN FAST POWER',
    shapeMarkup: `
      <rect x="210" y="168" width="180" height="240" rx="28" fill="#1E293B"/>
      <rect x="242" y="210" width="52" height="14" rx="7" fill="#38BDF8"/>
      <rect x="242" y="242" width="52" height="14" rx="7" fill="#38BDF8"/>
      <rect x="242" y="274" width="52" height="14" rx="7" fill="#94A3B8"/>
      <text x="300" y="362" text-anchor="middle" font-family="Inter, sans-serif" font-size="22" font-weight="700" fill="#E2E8F0">100W GaN</text>
    `,
  },
  'seed-ssd': {
    bg1: '#F8FAFC',
    bg2: '#F1F5F9',
    accent: '#4F46E5',
    label: 'NVME STORAGE',
    shapeMarkup: `
      <rect x="190" y="168" width="220" height="256" rx="28" fill="#0F172A"/>
      <rect x="212" y="190" width="176" height="212" rx="18" fill="#1E293B"/>
      <rect x="274" y="144" width="52" height="28" rx="6" fill="#CBD5E1"/>
      <circle cx="300" cy="296" r="36" fill="none" stroke="#6366F1" stroke-width="6"/>
    `,
  },
};

const CATEGORY_ARTWORK = {
  'cat-laptops': PRODUCT_ARTWORK['seed-laptop-silver'],
  'cat-smartphones': PRODUCT_ARTWORK['seed-phone-titanium'],
  'cat-electronics': PRODUCT_ARTWORK['seed-keyboard'],
  'cat-audio': PRODUCT_ARTWORK['seed-headphones'],
  'cat-fashion': PRODUCT_ARTWORK['seed-overshirt'],
  'cat-home': PRODUCT_ARTWORK['seed-coffeemaker'],
  'cat-beauty': PRODUCT_ARTWORK['seed-serum'],
  'cat-fitness': PRODUCT_ARTWORK['seed-yogamat'],
};

export function ensureSeedMediaAssets() {
  const productsDir = path.join(uploadsRoot, 'products');
  const categoriesDir = path.join(uploadsRoot, 'categories');
  fs.mkdirSync(productsDir, { recursive: true });
  fs.mkdirSync(categoriesDir, { recursive: true });

  for (const [key, cfg] of Object.entries(PRODUCT_ARTWORK)) {
    const filePath = path.join(productsDir, `${key}.svg`);
    fs.writeFileSync(filePath, createSvgWrapper(cfg), 'utf8');
  }

  for (const [key, cfg] of Object.entries(CATEGORY_ARTWORK)) {
    const filePath = path.join(categoriesDir, `${key}.svg`);
    fs.writeFileSync(filePath, createSvgWrapper(cfg), 'utf8');
  }
}
