/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        ipl: {
          gold: '#F59E0B',
          blue: '#1E40AF',
          orange: '#F97316',
          dark: '#070B14',
          card: '#0D1117',
          border: '#21262D',
          accent: '#3B82F6',
        },
      },
      animation: {
        'pulse-dot': 'pulse 1.2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'fade-in': 'fadeIn 0.5s ease-in-out',
        'slide-up': 'slideUp 0.4s ease-out',
        'scale-in': 'scaleIn 0.3s ease-out',
        'bar-fill': 'barFill 1.2s ease-out forwards',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        slideUp: { '0%': { transform: 'translateY(24px)', opacity: '0' }, '100%': { transform: 'translateY(0)', opacity: '1' } },
        scaleIn: { '0%': { transform: 'scale(0.93)', opacity: '0' }, '100%': { transform: 'scale(1)', opacity: '1' } },
        barFill: { '0%': { width: '0%' }, '100%': { width: 'var(--bar-width)' } },
        glow: { '0%': { boxShadow: '0 0 5px #F59E0B' }, '100%': { boxShadow: '0 0 20px #F59E0B, 0 0 40px #F59E0B44' } },
      },
      backgroundImage: {
        'ipl-gradient': 'linear-gradient(135deg, #070B14 0%, #0D1B2A 50%, #070B14 100%)',
        'gold-gradient': 'linear-gradient(90deg, #F59E0B, #FCD34D, #F59E0B)',
        'card-gradient': 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%)',
      },
    },
  },
  plugins: [],
}
