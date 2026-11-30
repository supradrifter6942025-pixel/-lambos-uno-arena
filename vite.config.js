import { defineConfig, loadEnv } from "vite";

// Expose only explicitly approved browser-safe Supabase values.
// Never expose SUPABASE_SERVICE_ROLE_KEY or other private credentials.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const publicValue = (name) => process.env[name] || env[name] || "";

  return {
    envPrefix: ["VITE_", "NEXT_PUBLIC_"],
    define: {
      "import.meta.env.SUPABASE_URL": JSON.stringify(publicValue("SUPABASE_URL")),
      "import.meta.env.SUPABASE_ANON_KEY": JSON.stringify(publicValue("SUPABASE_ANON_KEY")),
      "import.meta.env.SUPABASE_PUBLISHABLE_KEY": JSON.stringify(publicValue("SUPABASE_PUBLISHABLE_KEY")),
    },
  };
});
