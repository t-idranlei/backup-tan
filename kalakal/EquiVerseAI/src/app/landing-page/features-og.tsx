import { useEffect, useState } from "react";
import { X } from "lucide-react";

interface FeatureCard {
  label: string;
  description: string;
}

interface HeroSectionProps {
  features?: FeatureCard[];
}

const defaultFeatures: FeatureCard[] = [
  {
    label: "Advanced AI Models",
    description:
      "Access state-of-the-art AI models optimized for productivity, code generation, and intelligent decision-making across your workflows.",
  },
  {
    label: "Comprehensive Guidelines",
    description:
      "Follow curated best practices and internal policies to ensure responsible, effective, and compliant AI usage across your organization.",
  },
  {
    label: "Security & Compliance",
    description:
      "Ensure your AI tools and generated content meet company information security and data privacy standards.",
  },
];

interface FeatureCardModalProps {
  feature: FeatureCard | null;
  onClose: () => void;
}

function FeatureCardModal({ feature, onClose }: FeatureCardModalProps) {
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose]);

  useEffect(() => {
    document.body.style.overflow = feature ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [feature]);

  if (!feature) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md mx-4 rounded-2xl bg-white dark:bg-gray-900 shadow-2xl p-8 flex flex-col gap-6 animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 transition-colors"
          aria-label="Close modal"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="text-2xl font-bold text-[#002F87] dark:text-blue-400">
          {feature.label}
        </h3>

        <p className="text-gray-600 dark:text-gray-300 text-base leading-relaxed">
          {feature.description}
        </p>
      </div>
    </div>
  );
}

function HeroSection({ features = defaultFeatures }: HeroSectionProps) {
  const [selectedFeature, setSelectedFeature] = useState<FeatureCard | null>(null);

  return (
    <>
      <section
        id="features"
        className="relative overflow-hidden bg-cover bg-center bg-linear-to-b from-gray-700 to-gray-50 dark:from-gray-950 dark:to-gray-900 px-6 py-12 sm:py-6 transition-colors"
      >
        <div className="absolute inset-0 bg-white/60 dark:bg-gray-900/70" />

      <div className="relative z-10 mx-auto max-w-7xl flex justify-center items-center">
        <div className="h-full rounded-2xl bg-white/40 dark:bg-gray-900/40 backdrop-blur-md border border-white/40 dark:border-gray-700/50 shadow-xl p-6">
          <div className="flex flex-col gap-6">
            <h2 className="text-5xl! lg:text-5xl font-bold! tracking-tight text-[#002F87]! dark:text-blue-400! transition-colors">
              Everything you need to build with AI
            </h2>
            <div className="grid grid-cols-3 gap-5 mt-2 max-w-xl mx-auto w-full">
              {features.map((feature, index) => (
                <div
                  key={index}
                  onClick={() => setSelectedFeature(feature)}
                  className={`
                    rounded-lg bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm
                    border border-blue-500 dark:border-gray-700 text-xl
                     py-5 text-center font-semibold text-gray-700
                    dark:text-gray-200 shadow-md cursor-pointer
                    hover:shadow-lg hover:scale-105 hover:bg-blue-50
                    dark:hover:bg-blue-900/30 hover:border-blue-400
                    transition-all duration-200
                  `}
                >
                  {feature.label}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      </section>

      <FeatureCardModal
        feature={selectedFeature}
        onClose={() => setSelectedFeature(null)}
      />
    </>
  );
}

export default HeroSection;