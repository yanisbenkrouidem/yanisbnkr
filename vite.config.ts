import { defineConfig } from "vite";

// main.ts attend la police avant de peindre : il faut le await au premier niveau.
export default defineConfig({ build: { target: "es2022" } });
