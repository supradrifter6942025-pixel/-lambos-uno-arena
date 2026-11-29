import { defineConfig } from "vite";

// Expose only the public browser-safe prefixes used by this Vite app.
// Never place Supabase service-role keys in NEXT_PUBLIC_ or VITE_ variables.
export default defineConfig({
  envPrefix: ["VITE_", "NEXT_PUBLIC_"],
});
