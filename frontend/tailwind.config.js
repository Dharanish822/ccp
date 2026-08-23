module.exports = {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        surface: "#070b1c",
        surface2: "#0f1530",
        accent: "#7c3aed",
        accent2: "#22d3ee",
        muted: "#94a3b8",
      },
      boxShadow: {
        glow: "0 0 60px rgba(124, 58, 237, 0.22)",
      },
    },
  },
  plugins: [],
};
