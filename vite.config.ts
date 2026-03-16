import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

// https://vite.dev/config/
export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  resolve: {
    // Prevent "Invalid hook call" / dispatcher null issues caused by duplicated React copies
    dedupe: ["react", "react-dom"],
  },
  server: {
    // Avoid CORS issues in dev by proxying API calls to the backend.
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8000",
        changeOrigin: true,
      },
    },
  },
});
