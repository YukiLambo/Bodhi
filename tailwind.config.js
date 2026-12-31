/** @type {import('tailwindcss').Config} */
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: v('bg'),
        card: v('card'),
        ink: v('ink'),
        mute: v('mute'),
        accent: v('accent'),
        dai: v('dai'),
        gold: v('gold'),
        line: v('line'),
        // 固定色（日曆色點）
        dot: { gold: '#A87F14', dai: '#5F6265', tan: '#9A9DA1' },
      },
      fontFamily: {
        serif: ['"Noto Serif TC"', '"Songti TC"', 'serif'],
        sans: ['-apple-system', 'BlinkMacSystemFont', '"PingFang TC"', '"Noto Sans TC"', '"Microsoft JhengHei"', 'sans-serif'],
        num: ['-apple-system', 'BlinkMacSystemFont', '"PingFang TC"', '"Noto Sans TC"', 'sans-serif'],
      },
      borderRadius: { card: '22px', xl2: '24px' },
      transitionTimingFunction: { zen: 'cubic-bezier(0.45, 0, 0.55, 1)' },
      transitionDuration: { 400: '400ms', 500: '500ms', 600: '600ms' },
      letterSpacing: { sutra: '0.03em' },
      lineHeight: { sutra: '2', body: '1.65' },
      boxShadow: {
        glow: '0 1px 18px rgb(0 0 0 / 0.06)',
        soft: '0 8px 30px rgb(0 0 0 / 0.12)',
      },
      keyframes: {
        fadeUp: { '0%': { opacity: 0, transform: 'translateY(8px)' }, '100%': { opacity: 1, transform: 'none' } },
        sheetUp: { '0%': { transform: 'translateY(100%)' }, '100%': { transform: 'translateY(0)' } },
        fadeIn: { '0%': { opacity: 0 }, '100%': { opacity: 1 } },
        shimmer: { '0%,100%': { opacity: 0.55 }, '50%': { opacity: 1 } },
      },
      animation: {
        fadeUp: 'fadeUp 500ms cubic-bezier(0.45,0,0.55,1) both',
        sheetUp: 'sheetUp 480ms cubic-bezier(0.45,0,0.55,1) both',
        fadeIn: 'fadeIn 400ms ease-in-out both',
        shimmer: 'shimmer 4s ease-in-out infinite',
      },
    },
  },
  plugins: [],
};
