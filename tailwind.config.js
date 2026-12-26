/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        rsr: {
          blue: '#0B3673',
          darkBlue: '#072552',
          lightBlue: '#1552a4',
          accent: '#EAB308', // gold/yellow
          gold: '#FFD700',
          red: '#DC2626',
          bg: '#EAF0F8',
          card: '#FFFFFF',
        }
      },
      fontFamily: {
        khmer: ['"Kantumruy Pro"', '"Battambang"', 'sans-serif'],
        moul: ['"Moul"', 'serif'],
      }
    },
  },
  plugins: [],
}
