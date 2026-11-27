import type { Config } from "tailwindcss";
import preset from "@app/ui/tailwind-preset";

export default {
  presets: [preset as Config],
  content: ["./src/**/*.{ts,tsx}", "./content/**/*.ts"],
} satisfies Config;
