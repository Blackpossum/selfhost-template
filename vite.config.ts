import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: "src/client",
  plugins: [react()],
  build: {
    outDir: "../../dist/client",
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    // In development the API runs separately on :8080
    proxy: { "/api": "http://localhost:8080", "/healthz": "http://localhost:8080" },
  },
});
