/**
 * Dynamic theming system for CafeLoop
 * Allows the cafe owner to customize the single accent color
 */

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  let cleanHex = hex.replace('#', '');
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map(c => c + c).join('');
  }
  const num = parseInt(cleanHex, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function applyAccentColour(accentHex: string) {
  if (!accentHex || !accentHex.startsWith('#')) return;

  try {
    const { r, g, b } = hexToRgb(accentHex);
    
    // Hover: darken slightly
    const hoverR = Math.max(0, Math.floor(r * 0.88));
    const hoverG = Math.max(0, Math.floor(g * 0.88));
    const hoverB = Math.max(0, Math.floor(b * 0.88));

    // Dark: high contrast text
    const darkR = Math.max(0, Math.floor(r * 0.7));
    const darkG = Math.max(0, Math.floor(g * 0.7));
    const darkB = Math.max(0, Math.floor(b * 0.7));

    // Light: 8% opacity tint on white
    const light = `rgba(${r}, ${g}, ${b}, 0.08)`;
    const subtle = `rgba(${r}, ${g}, ${b}, 0.16)`;

    const root = document.documentElement;
    root.style.setProperty('--accent-color', accentHex);
    root.style.setProperty('--accent-hover', `rgb(${hoverR}, ${hoverG}, ${hoverB})`);
    root.style.setProperty('--accent-dark', `rgb(${darkR}, ${darkG}, ${darkB})`);
    root.style.setProperty('--accent-light', light);
    root.style.setProperty('--accent-subtle', subtle);
    root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
  } catch (err) {
    console.error('Failed to parse accent colour:', err);
  }
}
