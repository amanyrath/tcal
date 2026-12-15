import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Pin the timezone so local-calendar date logic is tested deterministically,
// regardless of the runner's timezone (CI runs in UTC). Only set a default so
// an explicit TZ in the environment still wins.
process.env.TZ ??= "America/Los_Angeles";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/api": {
        // Local preview without vercel dev: proxy to production API.
        target: process.env.VITE_API_PROXY ?? "https://touchstonecal.vercel.app",
        changeOrigin: true,
      },
      "/calendar.ics": {
        // Prefer a local ICS server when set (e.g. python -m touchstonecal serve).
        target:
          process.env.VITE_ICS_PROXY ??
          process.env.VITE_API_PROXY ??
          "https://touchstonecal.vercel.app",
        changeOrigin: true,
      },
    },
  },
});
