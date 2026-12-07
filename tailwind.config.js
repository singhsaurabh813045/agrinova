/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#f5f8f2',
        ink: '#0f2419',
        pine: {
          50: '#eef7f0',
          100: '#d7eadb',
          200: '#b2d6ba',
          300: '#83bb91',
          400: '#529a66',
          500: '#337c4c',
          600: '#22633b',
          700: '#1b4f30',
          800: '#173f28',
          900: '#123322',
          950: '#091f14',
        },
        harvest: {
          50: '#fffaeb',
          100: '#fef0c7',
          200: '#fedf89',
          300: '#fec84b',
          400: '#fdb022',
          500: '#f79009',
          600: '#dc6803',
          700: '#b54708',
          800: '#93370d',
          900: '#7a2e0e',
        },
      },
      fontFamily: {
        sans: ['Inter Variable', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        display: ['Manrope Variable', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        lift: '0 24px 60px -24px rgba(9, 31, 20, 0.28)',
        card: '0 1px 2px rgba(9, 31, 20, 0.04), 0 12px 32px -16px rgba(9, 31, 20, 0.16)',
      },
      backgroundImage: {
        grid: 'linear-gradient(to right, rgba(18,51,34,0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(18,51,34,0.055) 1px, transparent 1px)',
        'hero-glow':
          'radial-gradient(60% 60% at 75% 20%, rgba(163,230,53,0.22) 0%, transparent 60%), radial-gradient(50% 50% at 10% 80%, rgba(51,124,76,0.18) 0%, transparent 60%)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'grow-bar': {
          from: { transform: 'scaleX(0)' },
          to: { transform: 'scaleX(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-8px)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s ease-out both',
        'grow-bar': 'grow-bar 0.9s cubic-bezier(0.22, 1, 0.36, 1) both',
        float: 'float 6s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}
