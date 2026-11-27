import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: { entry: "src/index.ts", formats: ["es"], fileName: "halo-elements" },
    rollupOptions: { external: [/^lit/] },
    target: "es2022",
  },
});
