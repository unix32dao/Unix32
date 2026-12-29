/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      animation: {
        fadeIn: 'fadeIn 0.5s ease-in',
        gradientFlow: 'gradientFlow 8s ease infinite',
        scifiGradient: 'scifi-gradient 6s ease infinite',
      },
      keyframes: {
        fadeIn: {
          from: { opacity: 0 },
          to: { opacity: 1 },
        },
        gradientFlow: {
          '0%': { backgroundPosition: '0% 50%' },
          '50%': { backgroundPosition: '100% 50%' },
          '100%': { backgroundPosition: '0% 50%' },
        },
        'scifi-gradient': {
          '0%': { backgroundPosition: '0% 0%' },
          '50%': { backgroundPosition: '100% 100%' },
          '100%': { backgroundPosition: '0% 0%' },
        },
      },
    },
  },
  plugins: [],
  variants: {
    extend: {
      margin: ['rtl', 'ltr'],
      padding: ['rtl', 'ltr'],
      textAlign: ['rtl', 'ltr'],
      float: ['rtl', 'ltr'],
      justifyContent: ['rtl', 'ltr'],
      flexDirection: ['rtl', 'ltr'],
      borderWidth: ['rtl', 'ltr'],
      transform: ['rtl', 'ltr'],
      listStylePosition: ['rtl', 'ltr']
    }
  }
};