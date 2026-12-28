import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// No GitHub Pages o site fica em /crivo-demo-loja-skate/; o workflow define BASE_PATH.
// Na landing da CRIVO a demo vai para /demonstracoes/loja-skate/.
export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  plugins: [react()],
  server: { port: 5190 },
  build: { target: "es2022", assetsInlineLimit: 0 },
});
