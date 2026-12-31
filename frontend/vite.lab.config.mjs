import { defineConfig } from "vite";
export default defineConfig({
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    cors: false,
    proxy: {
      "^/incidents/INC-00[123]/(start|verify|reset|terminal|mentor|pulse)$": {
        target: "http://127.0.0.1:8001",
        changeOrigin: true,
      },
    },
  },
});
