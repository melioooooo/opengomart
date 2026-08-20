/**
 * OpenGomart - Luxury Minimalist Fashion Silhouette Artwork
 * High-definition, self-contained inline SVG artwork for every garment category.
 * 100% offline-ready with zero external dependencies.
 */

export function getCategorySvg(category: string, color = '#E8A44A'): string {
  const bg = '#16161B';
  const c = color || '#E8A44A';

  switch (category) {
    case 'hauts':
      return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" fill="none">
        <rect width="200" height="240" fill="${bg}"/>
        <path d="M70 40 L90 55 L110 55 L130 40 L165 70 L145 95 L130 85 L130 200 L70 200 L70 85 L55 95 L35 70 Z" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
        <line x1="100" y1="55" x2="100" y2="200" stroke="${c}" stroke-width="2" stroke-dasharray="4 4" stroke-opacity="0.4"/>
      </svg>`;

    case 'bas':
      return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" fill="none">
        <rect width="200" height="240" fill="${bg}"/>
        <path d="M60 40 L140 40 L135 200 L106 200 L100 110 L94 200 L65 200 Z" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
        <line x1="60" y1="52" x2="140" y2="52" stroke="${c}" stroke-width="2" stroke-opacity="0.5"/>
      </svg>`;

    case 'robes':
      return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" fill="none">
        <rect width="200" height="240" fill="${bg}"/>
        <path d="M80 35 L120 35 L125 90 L160 205 L40 205 L75 90 Z" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
        <line x1="75" y1="90" x2="125" y2="90" stroke="${c}" stroke-width="2" stroke-opacity="0.6"/>
      </svg>`;

    case 'vestes':
      return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" fill="none">
        <rect width="200" height="240" fill="${bg}"/>
        <path d="M65 35 L100 65 L135 35 L175 75 L150 105 L135 95 L135 210 L65 210 L65 95 L50 105 L25 75 Z" fill="${c}" fill-opacity="0.22" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
        <path d="M85 35 L100 90 L115 35" stroke="${c}" stroke-width="2"/>
        <line x1="100" y1="90" x2="100" y2="210" stroke="${c}" stroke-width="2" stroke-opacity="0.4"/>
      </svg>`;

    case 'chaussures':
      return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" fill="none">
        <rect width="200" height="240" fill="${bg}"/>
        <path d="M40 145 C40 120, 65 110, 95 125 L120 125 C145 125, 165 140, 165 160 L165 175 L35 175 L35 155 Z" fill="${c}" fill-opacity="0.2" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>
        <rect x="35" y="170" width="130" height="12" rx="4" fill="${c}" fill-opacity="0.4"/>
      </svg>`;

    case 'accessoires':
    default:
      return `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 240" fill="none">
        <rect width="200" height="240" fill="${bg}"/>
        <path d="M75 90 C75 55, 125 55, 125 90" stroke="${c}" stroke-width="3" fill="none"/>
        <rect x="50" y="90" width="100" height="95" rx="14" fill="${c}" fill-opacity="0.18" stroke="${c}" stroke-width="3"/>
        <circle cx="100" cy="120" r="6" fill="${c}"/>
      </svg>`;
  }
}
