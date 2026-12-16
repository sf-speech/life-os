/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--bg-paper) / <alpha-value>)',
        card: 'rgb(var(--bg-card) / <alpha-value>)',
        subtle: 'rgb(var(--bg-subtle) / <alpha-value>)',
        line: 'rgb(var(--border-line) / <alpha-value>)',
        ink: 'rgb(var(--text-ink) / <alpha-value>)',
        muted: 'rgb(var(--text-muted) / <alpha-value>)',
        matcha: 'rgb(var(--accent-matcha) / <alpha-value>)',
        sage: 'rgb(var(--accent-sage) / <alpha-value>)',
        terracotta: 'rgb(var(--accent-terracotta) / <alpha-value>)',
        mist: 'rgb(var(--accent-mist) / <alpha-value>)',
      },
      fontFamily: {
        sans: [
          '"Noto Sans TC"',
          '"PingFang HK"',
          '"PingFang TC"',
          '"Hiragino Sans TC"',
          '"Microsoft JhengHei"',
          'sans-serif',
        ],
      },
      boxShadow: {
        card: '0 2px 10px -2px rgb(var(--shadow-color) / 0.06), 0 1px 3px 0 rgb(var(--shadow-color) / 0.04)',
        float: '0 10px 28px -6px rgb(var(--shadow-color) / 0.14), 0 4px 10px -2px rgb(var(--shadow-color) / 0.06)',
      },
    },
  },
  plugins: [],
};
