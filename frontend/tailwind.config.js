/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          deep: '#044E32',
          vibrant: '#088F5A',
          darker: '#033B26',
          gold: '#D4A017',
          goldLight: '#EAB308',
          goldText: '#8A6508',
          surface: '#F3F7F5',
        },
        gold: {
          DEFAULT: '#D4A017',
          light: '#FDE68A',
          dark: '#8A6508',
        },
        canvas: '#F3F7F5',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        serif: ['"Lora"', 'Georgia', 'serif'],
      },
      keyframes: {
        'modal-pop': {
          '0%': { opacity: '0', transform: 'translateY(12px) scale(0.96)' },
          '100%': { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
      animation: {
        'modal-pop': 'modal-pop 0.28s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fade-in 0.2s ease-out both',
      },
    },
  },
  plugins: [],
};
