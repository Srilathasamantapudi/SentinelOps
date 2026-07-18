/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // High-end premium slate and intelligence blue theme palette
        brand: {
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#bae0fd',
          300: '#7cc8fc',
          400: '#38a9f8',
          500: '#0e8ce9',
          600: '#026ec7',
          700: '#0355a1',
          800: '#074885',
          900: '#0c3d6e',
          950: '#062349',
        },
        slate: {
          950: '#0a0f1d', // Ultra dark background color
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      }
    },
  },
  plugins: [],
}
