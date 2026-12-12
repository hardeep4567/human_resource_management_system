module.exports = {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  safelist: ['animate-shimmer', 'animate-fast-spin', 'animate-toast-in'],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      keyframes: {
        shimmer: {
          to: { backgroundPosition: '-200% 0' },
        },
        spin: {
          to: { transform: 'rotate(360deg)' },
        },
        'toast-in': {
          from: { transform: 'translateY(8px)', opacity: '0' },
          to: { transform: 'none', opacity: '1' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.4s infinite',
        'fast-spin': 'spin .7s linear infinite',
        'toast-in': 'toast-in .22s ease',
      },
    },
  },
  plugins: [],
};
