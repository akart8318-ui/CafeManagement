/**
 * Dynamic theming system for Globe Bakers & Cafe / CafeLoop
 * Allows Super Admin / Owner to customize the primary brand color while keeping gold & cream harmonies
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

export function applyAccentColour(accentHex: string, goldHex: string = '#D4A13E') {
  if (!accentHex || !accentHex.startsWith('#')) return;

  try {
    const { r, g, b } = hexToRgb(accentHex);

    const hoverR = Math.max(0, Math.floor(r * 0.82));
    const hoverG = Math.max(0, Math.floor(g * 0.82));
    const hoverB = Math.max(0, Math.floor(b * 0.82));

    const darkR = Math.max(0, Math.floor(r * 0.65));
    const darkG = Math.max(0, Math.floor(g * 0.65));
    const darkB = Math.max(0, Math.floor(b * 0.65));

    const light = `rgba(${r}, ${g}, ${b}, 0.08)`;
    const subtle = `rgba(${r}, ${g}, ${b}, 0.18)`;

    const root = document.documentElement;
    root.style.setProperty('--accent-color', accentHex);
    root.style.setProperty('--accent-hover', `rgb(${hoverR}, ${hoverG}, ${hoverB})`);
    root.style.setProperty('--accent-dark', `rgb(${darkR}, ${darkG}, ${darkB})`);
    root.style.setProperty('--accent-light', light);
    root.style.setProperty('--accent-subtle', subtle);
    root.style.setProperty('--accent-rgb', `${r}, ${g}, ${b}`);
    if (goldHex && goldHex.startsWith('#')) {
      root.style.setProperty('--brand-gold', goldHex);
    }
  } catch (err) {
    console.error('Failed to parse accent colour:', err);
  }
}
