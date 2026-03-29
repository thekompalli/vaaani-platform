/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./frontendv2/index.html",
    "./frontendv2/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // The Void: Deep, rich backgrounds (Dynamic Theme)
        void: {
          900: "var(--bg-void-900)", // Main bg
          800: "var(--bg-void-800)", // Panel bg
          700: "var(--bg-void-700)", // Hover state
        },
        // The Neon: Accents
        cyan: {
          400: "#22D3EE",
          500: "#06B6D4",
          glow: "rgba(34, 211, 238, 0.6)",
        },
        violet: {
          400: "#A78BFA",
          500: "#8B5CF6",
          glow: "rgba(167, 139, 250, 0.6)",
        },
        // Semantic
        success: "#10B981",
        warning: "#F59E0B",
        error: "#EF4444",
        // Dynamic Text Colors
        skin: {
          base: "var(--text-main)",
          muted: "var(--text-muted)",
          border: "var(--border-color)",
        }
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'cyber-grid': "url('data:image/svg+xml,%3Csvg width=\"40\" height=\"40\" xmlns=\"http://www.w3.org/2000/svg\"%3E%3Cpath d=\"M0 0h40v40H0z\" fill=\"none\"/%3E%3Cpath d=\"M0 40h40M40 0v40\" stroke=\"%2322d3ee\" stroke-opacity=\"0.05\" stroke-width=\"1\"/%3E%3C/svg%3E')",
      },
      animation: {
        "pulse-slow": "pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "float": "float 6s ease-in-out infinite",
        "glow": "glow 2s ease-in-out infinite",
        "slide-up": "slideUp 0.5s ease-out forwards",
        "typewriter": "typewriter 2s steps(40, end)",
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        glow: {
          '0%, 100%': { opacity: '1', filter: 'brightness(100%)' },
          '50%': { opacity: '0.8', filter: 'brightness(150%)' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        typewriter: {
          '0%': { width: '0' },
          '100%': { width: '100%' },
        }
      },
      backdropBlur: {
        xs: '2px',
      },
      boxShadow: {
        'cyber-md': '0 4px 6px -1px rgba(var(--shadow-color-rgb), 0.1), 0 2px 4px -1px rgba(var(--shadow-color-rgb), 0.06)',
        'cyber-lg': '0 10px 15px -3px rgba(var(--shadow-color-rgb), 0.1), 0 4px 6px -2px rgba(var(--shadow-color-rgb), 0.05)',
        'cyber-xl': '0 20px 25px -5px rgba(var(--shadow-color-rgb), 0.1), 0 10px 10px -5px rgba(var(--shadow-color-rgb), 0.04)',
        'cyber-floating': '0 20px 50px -12px rgba(var(--shadow-color-rgb), 0.25)',
      }
    },
  },
  plugins: [],
};
