/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: '#0F1117',
        card: '#1A1D27',
        indigo: { DEFAULT: '#6366F1', light: '#818CF8', dark: '#4F46E5' },
        emerald: { DEFAULT: '#10B981' },
        amber: { DEFAULT: '#F59E0B' },
        danger: '#EF4444',
        muted: '#94A3B8',
      },
      fontFamily: {
        sans: ['DM Sans', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
