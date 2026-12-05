// Shared Tailwind CSS Configuration for ISHCream Multi-Page Site
window.tailwind = window.tailwind || {};
window.tailwind.config = {
  theme: {
    extend: {
      colors: {
        alabaster: '#FBF9F5',
        sand: '#F3EFE6',
        oat: '#EAE2D3',
        espresso: '#1C1917',
        stonewarm: '#57534E',
        gold: {
          DEFAULT: '#B8864D',
          light: '#D4AF7A',
          dark: '#8F6432',
        },
        olive: '#4B5842',
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        luxury: '0 20px 50px -15px rgba(28, 25, 23, 0.12)',
        soft: '0 10px 30px -10px rgba(28, 25, 23, 0.08)',
      },
    },
  },
};
