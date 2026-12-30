import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  // The backend's CORS_ORIGINS names this port, so do not silently take another.
  server: { port: 5173, strictPort: true },
  // One file of 250 kB compressed, for a handful of people who keep it open.
  build: { chunkSizeWarningLimit: 900 },
  test: {
    environment: "jsdom",
    setupFiles: "./test/setup.ts",
    env: { VITE_API_URL: "http://api.test" },
    restoreMocks: true,
  },
});
