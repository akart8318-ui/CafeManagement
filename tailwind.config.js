/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        accent: {
          DEFAULT: 'var(--accent-color, #173A2C)',
          hover: 'var(--accent-hover, #102A20)',
          light: 'var(--accent-light, #F5ECD7)',
          subtle: 'var(--accent-subtle, #E8D7B4)',
          dark: 'var(--accent-dark, #0D2219)',
        },
        globe: {
          green: '#173A2C',
          pine: '#0F281E',
          forest: '#1E4A39',
          gold: '#D4A13E',
          amber: '#C48F2D',
          cream: '#FAF4E6',
          parchment: '#F4EBD7',
        },
        stone: {
          150: '#EFECE6',
          750: '#35312E',
          850: '#211F1D',
        },
      },
      borderRadius: {
        '2xl': '1.25rem',
        '3xl': '1.75rem',
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        'soft': '0 4px 24px -2px rgba(23, 58, 44, 0.08), 0 2px 6px -1px rgba(23, 58, 44, 0.04)',
        'float': '0 14px 36px -4px rgba(15, 40, 30, 0.18), 0 4px 12px -2px rgba(15, 40, 30, 0.08)',
        'gold': '0 6px 20px -4px rgba(212, 161, 62, 0.35)',
      }
    },
  },
  plugins: [],
}
