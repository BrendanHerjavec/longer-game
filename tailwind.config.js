/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Bebas Neue"', '"Impact"', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
      },
      colors: {
        cream: '#FFF8E7',
        ink: '#0E0E10',
        hot: '#FF3B3B',
        cool: '#2C6EF2',
        gold: '#FFC83D',
      },
    },
  },
  plugins: [],
};
