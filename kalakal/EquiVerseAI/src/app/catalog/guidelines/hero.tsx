import guidelineImg from "../../assets/guidelineBg.jpg";

function hero() {
  return (
    <section
      id="catalog"
      className="relative overflow-hidden bg-cover bg-center px-6 py-6 transition-colors"
      style={{ backgroundImage: `url(${guidelineImg})` }}
    >
      <div className="absolute inset-0 bg-white/70 dark:bg-gray-900/80" />
      <div className="relative z-12">
        <div className="mx-auto max-w-7xl">
          <div className="text-center mb-8">
            <div className="flex flex-col gap-8">
              <div className="flex flex-col gap-4">
                <h1 className="text-6xl! sm:text-5xl lg:text-6xl font-bold! tracking-tight text-[#002F87]! font-ubuntu! dark:text-blue-400!  transition-colors">
                  Staff Guidelines for Safe AI use
                </h1>
                <p className="mt-4! -pt-[2rem]! text-lg text-gray-600 dark:text-gray-300 max-w-2xl mx-auto! text-center!">
                  Find the right AI tool for any task. Each entry shows which
                  tools to use, applicable{" "}
                  <a
                    href="https://drive.google.com/file/d/1OIhA9xHPK-_aOhtnbn9WuWpR_O6SnR9q/view?usp=sharing"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-blue-400 underline hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
                  >DPA</a>{" "}
                   and <a href="https://drive.google.com/file/d/1vRaG95OAuyU83V_IoEdBzWxz7KXHKY-V/view?usp=sharing"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 dark:text-blue-400 underline hover:text-blue-800 dark:hover:text-blue-300 transition-colors">
                    InfoSec</a> guidelines, safety and compliance requirements,
                  and when human review, privacy checks, or security approval
                  are required before using or sharing the output.
                </p>
                <div className="items-center">
                  <span className="inline-flex items-center gap-2 rounded-full bg-blue-100 border-blue-900! px-4 py-1.5 text-sm font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-400 w-fit">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    Aligned to AI Governance Framework and Company Standards.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default hero;
