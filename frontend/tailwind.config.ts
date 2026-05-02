/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // ─── Brand palette ────────────────────────────────────────────────
        primary: {
          50:  '#eef2ff',
          100: '#e0e7ff',
          200: '#c7d2fe',
          300: '#a5b4fc',
          400: '#818cf8',
          500: '#6366f1',  // default
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
        secondary: {
          500: '#8b5cf6',
          600: '#7c3aed',
        },
        success: {
          400: '#34d399',
          500: '#10b981',
          600: '#059669',
        },
        warning: {
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
        },
        danger: {
          400: '#fb7185',
          500: '#ef4444',
          600: '#dc2626',
        },
        // ─── Dark surface system ──────────────────────────────────────────
        surface: {
          950: '#0b0b14',  // page background
          900: '#13131f',  // sidebar
          800: '#1a1a2e',  // cards
          700: '#20203a',  // elevated cards
          600: '#2d2d4e',  // borders
          500: '#3d3d60',  // subtle borders
          400: '#6b6b8a',  // muted text
          300: '#9494b0',  // secondary text
          200: '#c4c4d4',  // primary text dim
          100: '#e2e2ee',  // primary text
          50:  '#f4f4f9',  // highlights
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Fira Code', 'Cascadia Code', 'monospace'],
      },
      borderRadius: {
        xl:    '12px',
        '2xl': '16px',
        '3xl': '24px',
      },
      boxShadow: {
        xs:    '0 1px 2px rgba(15,23,42,0.06)',
        sm:    '0 1px 3px rgba(15,23,42,0.08), 0 1px 2px rgba(15,23,42,0.04)',
        card:  '0 4px 16px rgba(15,23,42,0.07), 0 1px 4px rgba(15,23,42,0.04)',
        lg:    '0 10px 40px rgba(15,23,42,0.10)',
        glow:         '0 0 0 3px rgba(79,70,229,0.25), 0 4px 16px rgba(79,70,229,0.18)',
        'glow-green': '0 0 0 3px rgba(5,150,105,0.20), 0 4px 16px rgba(5,150,105,0.15)',
        'glow-red':   '0 0 0 3px rgba(220,38,38,0.20), 0 4px 16px rgba(220,38,38,0.15)',
      },
      animation: {
        'fade-in':    'fadeIn 0.25s ease-out',
        'slide-up':   'slideUp 0.3s cubic-bezier(0.16,1,0.3,1)',
        'slide-in':   'slideIn 0.3s cubic-bezier(0.16,1,0.3,1)',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'shimmer':    'shimmer 1.5s infinite',
      },
      keyframes: {
        fadeIn:  { '0%': { opacity: '0' },  '100%': { opacity: '1' } },
        slideUp: { '0%': { opacity: '0', transform: 'translateY(16px)' }, '100%': { opacity: '1', transform: 'translateY(0)' } },
        slideIn: { '0%': { opacity: '0', transform: 'translateX(-16px)' }, '100%': { opacity: '1', transform: 'translateX(0)' } },
        shimmer: { '0%': { backgroundPosition: '-200% 0' }, '100%': { backgroundPosition: '200% 0' } },
      },
    },
  },
  plugins: [],
}
