/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#080E1E',
          900: '#0F172A',
          800: '#1E293B',
          700: '#334155',
        },
        accent: {
          500: '#F97316',
          600: '#EA580C',
          50: '#FFF7ED',
          100: '#FFEDD5',
        },
      },
    },
  },
  plugins: [],
};
