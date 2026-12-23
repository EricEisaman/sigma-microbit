import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const appRoot = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig(({ command }) => ({
  base: command === "build" ? "/sigma-microbit/" : "/",
  resolve: {
    alias: {
      "@microbit/microbit-connection/bluetooth": resolve(
        appRoot,
        "../../packages/microbit-connection/src/bluetooth/index.ts",
      ),
      "@microbit/microbit-connection/usb": resolve(
        appRoot,
        "../../packages/microbit-connection/src/usb/index.ts",
      ),
      "@microbit/microbit-connection/universal-hex": resolve(
        appRoot,
        "../../packages/microbit-connection/src/universal-hex/index.ts",
      ),
      "@microbit/microbit-connection": resolve(
        appRoot,
        "../../packages/microbit-connection/src/index.ts",
      ),
    },
  },
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
}));
