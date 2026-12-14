/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#FFF6EA', 100: '#FFE9CC', 200: '#FFD199', 300: '#FFB55C',
          400: '#FFA12E', 500: '#F99106', 600: '#E07A00', 700: '#B95F02', 800: '#934A08', 900: '#783E0B',
        },
        navy: {
          50: '#EEF3FC', 100: '#D8E3F7', 200: '#B1C7EE', 300: '#7FA2E0', 400: '#4A78CC',
          500: '#2459B8', 600: '#12459F', 700: '#0B3A8C', 800: '#0A2E70', 900: '#08235A', 950: '#051538',
        },
        ink: { DEFAULT: '#1E2124', soft: '#4B5157', muted: '#7A8087' },
        kente: { gold: '#F4B400', green: '#0F9D58', red: '#D93025' },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['Rajdhani', '"Plus Jakarta Sans"', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(16,24,40,.04), 0 4px 16px rgba(16,24,40,.06)',
        lift: '0 12px 32px -8px rgba(16,24,40,.18)',
        glow: '0 8px 24px -6px rgba(249,145,6,.45)',
      },
      keyframes: {
        'slide-up': { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        'slide-left': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        marquee: { from: { transform: 'translateX(0)' }, to: { transform: 'translateX(-50%)' } },
        'pop-in': { '0%': { transform: 'scale(.6)', opacity: 0 }, '60%': { transform: 'scale(1.15)', opacity: 1 }, '100%': { transform: 'scale(1)' } },
        ring: { '0%,100%': { transform: 'rotate(0)' }, '15%': { transform: 'rotate(14deg)' }, '30%': { transform: 'rotate(-12deg)' }, '45%': { transform: 'rotate(8deg)' }, '60%': { transform: 'rotate(-6deg)' }, '75%': { transform: 'rotate(2deg)' } },
      },
      animation: {
        'slide-up': 'slide-up .28s cubic-bezier(.22,1,.36,1)',
        'slide-left': 'slide-left .28s cubic-bezier(.22,1,.36,1)',
        'fade-in': 'fade-in .2s ease-out',
        'pop-in': 'pop-in .35s cubic-bezier(.22,1,.36,1)',
        ring: 'ring 1s ease-in-out',
      },
    },
  },
  plugins: [],
};
