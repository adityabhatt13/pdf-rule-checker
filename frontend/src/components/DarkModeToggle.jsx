import { Moon, Sun } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function DarkModeToggle({ themeName, setThemeName }) {
  const isDark = themeName === "dark";

  const toggle = () => setThemeName(prev => (prev === "dark" ? "light" : "dark"));

  return (
    <button
      onClick={toggle}
      className="theme-toggle-button"
      style={{
        fontSize: "2rem",
        color: isDark ? "#60a5fa" : "#f59e0b",
        background: "transparent",
        border: "none",
        cursor: "pointer",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      aria-label="Toggle theme"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={isDark ? "moon" : "sun"}
          initial={{ scale: 0.5, rotate: -90, opacity: 0 }}
          animate={{ scale: 1, rotate: 0, opacity: 1 }}
          exit={{ scale: 0.5, rotate: 90, opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          {isDark ? <Moon size={28} /> : <Sun size={28} />}
        </motion.div>
      </AnimatePresence>
    </button>
  );
}
