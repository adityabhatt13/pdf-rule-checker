import "@theme-toggles/react/css/around.css";
import { Around } from "@theme-toggles/react";

export default function DarkModeToggle({ themeName, setThemeName }) {
  const toggle = () => setThemeName(prev => prev === "dark" ? "light" : "dark");
  return (
      <Around 
      duration={750} 
      toggled={themeName === "dark"}
      toggle={toggle}
      className="theme-toggle-button"
      style={{
        fontSize: '2rem',
        color: themeName === "dark" ? '#60a5fa' : '#f59e0b',
        cursor: 'pointer',
      }}
    />
  );
}