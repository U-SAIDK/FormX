/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50:  '#f0f4ff',
          100: '#dde8ff',
          200: '#c0ccff',
          300: '#96a3fd',
          400: '#7b82fb',
          500: '#6b73ff',
          600: '#4f56f7',
          700: '#3d44e0',
          800: '#2f35b8',
          900: '#1e2480',
        },
      },
    },
  },
  plugins: [],
}
