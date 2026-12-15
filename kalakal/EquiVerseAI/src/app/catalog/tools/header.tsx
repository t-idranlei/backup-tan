import { Button } from "../../components/ui/button";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "../../landing-page/theme-provider";
import { Link } from "react-router-dom";

function header() {
  const { theme, toggleTheme } = useTheme();
  return (
    <header className="sticky -mt-2 w-full border-b bg-white/95 dark:bg-gray-950/95 backdrop-blur supports-backdrop-filter:bg-white/60 dark:supports-backdrop-filter:bg-gray-950/60 dark:border-gray-800 transition-colors">
      <div className="mx-auto max-w-7xl px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <Link
              to="/"
              className="flex text-xl font-bold text-[#002F87] dark:text-blue-400 font-ubuntu hover:opacity-80 w-fit"
            >
              EquiVerseAI
            </Link>
          </div>

          <nav className="flex-1 flex justify-center gap-10">
            <Link
              to="/"
              className="text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Home
            </Link>
            <Link
              to="/catalog"
              className="text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Catalog
            </Link>
            <Link
              to="/guidelines"
              className="text-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-colors"
            >
              Guidelines
            </Link>
          </nav>


          <div className="flex-1 flex items-center justify-end gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="hover:bg-gray-100 dark:hover:bg-gray-800"
            >
              {theme === "light" ? (
                <Moon className="size-5" />
              ) : (
                <Sun className="size-5" />
              )}
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}

export default header;
