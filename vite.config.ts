import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    strictPort: true,
  },
  build: {
    rolldownOptions: {
      output: {
        // Manual grouping is paired with strict order to avoid side-effect reordering.
        strictExecutionOrder: true,
        codeSplitting: {
          groups: [
            {
              name: "aws-amplify",
              test: /node_modules[\\/](?:aws-amplify|@aws-amplify)(?:[\\/]|$)/,
              priority: 30,
              entriesAware: true,
              minSize: 20_000,
              maxSize: 260_000,
            },
            {
              name: "charts-vendor",
              test: /node_modules[\\/](?:recharts|d3-[^\\/]+)(?:[\\/]|$)/,
              priority: 20,
              entriesAware: true,
              minSize: 20_000,
              maxSize: 260_000,
            },
          ],
        },
      },
    },
  },
});
