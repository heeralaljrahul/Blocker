import type { Config } from "tailwindcss";
import { colors, radii, fontFamily, motion, layout } from "./tokens";

/** Tailwind preset that exposes every design token as a theme value. */
const preset: Partial<Config> = {
  theme: {
    extend: {
      colors,
      borderRadius: radii,
      fontFamily: {
        display: [...fontFamily.display],
        sans: [...fontFamily.sans],
      },
      transitionDuration: motion.duration,
      transitionTimingFunction: motion.easing,
      maxWidth: { page: layout.maxWidth },
      keyframes: {
        rise: {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
    },
  },
};

export default preset;
