import type { Config } from "tailwindcss";
import preset from "@app/ui/tailwind-preset";

export default {
  presets: [preset as Config],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
} satisfies Config;
