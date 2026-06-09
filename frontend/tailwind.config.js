/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        cormorant: ['"Cormorant Garamond"', 'serif'],
        dm: ['"DM Sans"', 'sans-serif'],
      },
      colors: {
        gold: '#C9A84C',
        'gold-light': '#E4C97A',
        'dark-bg': '#0A0A0A',
        'dark-surface': '#111111',
        'dark-card': '#1A1A1A',
        cream: '#FAF9F6',
        charcoal: '#1C1C1C',
      },
      animation: {
        'pan-left': 'panLeft 40s linear infinite',
        'pan-left-slow': 'panLeft 60s linear infinite',
        'spin-bottle': 'spinBottle 8s linear infinite',
        'marquee': 'marquee 20s linear infinite',
        'fade-up': 'fadeUp 0.6s ease forwards',
        'slide-in-right': 'slideInRight 0.5s ease forwards',
      },
      keyframes: {
        panLeft: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        spinBottle: {
          '0%': { transform: 'rotate(0deg)' },
          '100%': { transform: 'rotate(360deg)' },
        },
        marquee: {
          '0%': { transform: 'translateX(0)' },
          '100%': { transform: 'translateX(-50%)' },
        },
        fadeUp: {
          '0%': { opacity: '0', transform: 'translateY(30px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(60px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
      },
    },
  },
  plugins: [],
}
