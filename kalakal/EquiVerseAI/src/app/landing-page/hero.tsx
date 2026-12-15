import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Button } from "../components/ui/button";
import itImage from "../assets/IMG_9629-scaled.jpg";

export default function Hero() {
  return (
    <section
      id="features"
      className="relative overflow-hidden bg-cover bg-center px-6 py-24 sm:py-18 transition-colors"
      style={{ backgroundImage: `url(${itImage})` }}
    >
      <div className="absolute inset-0 bg-white/60 dark:bg-gray-900/70" />

      <div className="relative z-10 mx-auto max-w-7xl flex justify-center items-center">
        <div className="grid gap-12 lg:grid-cols-1 lg:gap-16 items-stretch">
          <div className="h-full rounded-2xl bg-white/30 dark:bg-gray-900/40 backdrop-blur-md border border-white/40 dark:border-gray-700/50 shadow-xl p-8">
            <div className="flex flex-col gap-6 items-center">
              <h1 className="text-7xl lg:text-7xl font-bold! tracking-tight text-[#002F87]! dark:text-blue-400! transition-colors">
                Discover the right AI for every task
              </h1>
              <p className="text-base text-gray-600 dark:text-gray-300 max-w-xl flex items-center">
                Explore a curated AI toolkit catalog and staff guidelines for
                safe AI usage, designed to enhance productivity, workflows, and
                enable smarter teamwork. It provides practical tools, use cases,
                and integration standards to help users safely incorporate AI
                into their workflows while optimizing efficiency and task
                performance.
              </p>
              <div>
                <Link to="/catalog">
                  <Button
                    size="lg"
                    className="border border-blue-500 text-black text-base bg-white hover:bg-blue-800 hover:text-white dark:bg-blue-600 dark:hover:bg-blue-700 dark:text-white"
                  >
                    Browse Catalog
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
