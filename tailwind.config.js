/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        elevated: 'var(--bg-elevated)',
        borderSubtle: 'var(--border-subtle)',
        gold: '#F5C518',
        best: '#2ED573',
        blunder: '#FF4757',
        brilliant: '#48DBFB',
        great: '#5C9CE6',
        inaccuracy: '#F7C948',
        mistake: '#FF9F43',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 8px 30px rgba(0, 0, 0, 0.25)',
        glowGold: '0 0 24px rgba(245, 197, 24, 0.22)',
      },
    },
  },
  plugins: [],
};
