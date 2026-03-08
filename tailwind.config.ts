import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Warm, cozy color palette
        peach: {
          50: '#fef7f4',
          100: '#fdeee8',
          200: '#fbd9cc',
          300: '#f8bda5',
          400: '#f49672',
          500: '#ee7548',
          600: '#dc5a2d',
          700: '#b74623',
          800: '#943b22',
          900: '#783420',
        },
        coral: {
          50: '#fff5f3',
          100: '#ffe8e4',
          200: '#ffd5cd',
          300: '#ffb5a8',
          400: '#ff8a74',
          500: '#f86549',
          600: '#e5482c',
          700: '#c13a21',
          800: '#9f331f',
          900: '#842f1f',
        },
        cream: {
          50: '#fffdfb',
          100: '#fff9f5',
          200: '#fff3ea',
          300: '#ffe8d9',
          400: '#ffd9c2',
          500: '#ffc49f',
          600: '#e5a67a',
          700: '#bf8259',
          800: '#996240',
          900: '#734a30',
        },
        sage: {
          50: '#f6f7f5',
          100: '#e9ebe6',
          200: '#d4d9ce',
          300: '#b5bfab',
          400: '#96a285',
          500: '#798668',
          600: '#5e6b51',
          700: '#4b5542',
          800: '#3e4637',
          900: '#353c30',
        },
        lavender: {
          50: '#faf8fc',
          100: '#f4f0f9',
          200: '#ebe3f4',
          300: '#dacceb',
          400: '#c4abde',
          500: '#a985cc',
          600: '#9066b5',
          700: '#79529a',
          800: '#65457f',
          900: '#543a68',
        },
      },
      fontFamily: {
        sans: ['var(--font-nunito)', 'system-ui', 'sans-serif'],
        display: ['var(--font-quicksand)', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        'xl': '1rem',
        '2xl': '1.5rem',
        '3xl': '2rem',
      },
      boxShadow: {
        'soft': '0 4px 20px -2px rgba(0, 0, 0, 0.06)',
        'soft-lg': '0 10px 40px -4px rgba(0, 0, 0, 0.08)',
        'glow': '0 0 20px rgba(244, 150, 114, 0.3)',
        'glow-lg': '0 0 40px rgba(244, 150, 114, 0.4)',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-soft': 'pulse-soft 2s ease-in-out infinite',
        'wiggle': 'wiggle 0.5s ease-in-out',
        'fade-in': 'fade-in 0.5s ease-out',
        'slide-up': 'slide-up 0.5s ease-out',
        'bounce-soft': 'bounce-soft 2s ease-in-out infinite',
      },
      keyframes: {
        'float': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
        'wiggle': {
          '0%, 100%': { transform: 'rotate(-3deg)' },
          '50%': { transform: 'rotate(3deg)' },
        },
        'fade-in': {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'bounce-soft': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
      },
    },
  },
  plugins: [],
}

export default config

