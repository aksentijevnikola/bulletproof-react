import { useTheme } from "../theme-provider";

export function ThemeControl() {
  const { theme, setTheme } = useTheme();

  return (
    <label className="flex items-center gap-2 text-sm">
      Theme
      <select
        className="bg-background border-control-border rounded-md border px-2 py-1.5"
        value={theme}
        onChange={(event) => {
          const value = event.currentTarget.value;
          if (value === "system" || value === "light" || value === "dark") setTheme(value);
        }}
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label>
  );
}
