import steps from "../assets/plane-infographic.png";
import stepsDarkMode from "../assets/dark-plane-infographic.png";

export function features() {
  return (
    <section
      id="/steps"
      className="bg-gray-50 dark:bg-gray-900 px-12 py-12 sm:py-12 transition-colors"
    >
      <div className="mx-auto max-w-8xl">
        <div className="text-center mb-16">
          <h2 className="text-4xl! font-bold! font-ubuntu! tracking-tight text-[#002F87]! dark:text-blue-400! sm:text-5xl text-center">
            See how it works in 3 simple steps.
          </h2>
          <p className="mt-4 text-lg text-gray-600  mx-auto text-center dark:text-white">
            Explore, choose, and apply — in three simple steps. Unlock practical
            AI tools and use cases that streamline everyday work, improve
            efficiency, and help teams collaborate smarter.
          </p>
        </div>

        <div className="flex justify-center items-center">
          <img
            src={steps}
            alt="3-step AI use Infographic"
            className="w-full max-w-3xl h-auto block dark:hidden"
          />
          <img
            src={stepsDarkMode}
            alt="3-step AI use Infographic"
            className="w-full max-w-3xl h-auto hidden dark:block"
          />
        </div>
      </div>
    </section>
  );
}

export default features;
