/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Prompt', 'ui-sans-serif', 'system-ui']
      },
      colors: {
        pea: {
          50: '#f6effa',
          100: '#ead7f2',
          500: '#7b1fa2',
          600: '#6a1b9a',
          700: '#531579',
          900: '#2b1238'
        }
      }
    }
  },
  plugins: []
};
