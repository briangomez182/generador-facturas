/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fdf3f3',
          100: '#fbe4e4',
          200: '#f6cdce',
          300: '#eea9aa',
          400: '#e17779',
          500: '#d14e50',
          600: '#c13234',
          700: '#a12729',
          800: '#852426',
          900: '#6f2325',
        },
        blush: '#f6f0f2',
        ink: '#2b2b33',
      },
      fontFamily: {
        sans: ['Rubik', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['Inconsolata', 'Consolas', 'ui-monospace', 'monospace'],
        script: ['Quintessential', 'serif'],
      },
      boxShadow: {
        card: '0 18px 40px -18px rgba(120, 30, 40, 0.22), 0 2px 6px rgba(0,0,0,0.04)',
        lift: '0 10px 24px -8px rgba(193, 50, 52, 0.55)',
      },
      keyframes: {
        'fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
        'slide-up': {
          from: { opacity: 0, transform: 'translateY(16px)' },
          to: { opacity: 1, transform: 'translateY(0)' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-5px)' },
          '40%, 80%': { transform: 'translateX(5px)' },
        },
      },
      animation: {
        'fade-in': 'fade-in .5s ease-out both',
        'slide-up': 'slide-up .6s cubic-bezier(.2,.8,.2,1) both',
        shake: 'shake .4s ease-in-out',
      },
    },
  },
  plugins: [],
};
