import itImage from "../../assets/toolsBg.jpg";
function hero() {
  return (
    <section
      id="catalog"
      className="relative overflow-hidden bg-cover bg-center px-2 -py-1 transition-colors"
      style={{ backgroundImage: `url(${itImage})` }}
    >
      <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80" />
      <div className="relative z-12">
        <div className="mx-auto max-w-5xl">
        <div className="text-center mb-6">
          <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-4">
              <h1 className="text-7xl! sm:text-5xl lg:text-6xl font-bold! tracking-tight text-[#002F87]! dark:text-blue-400!  transition-colors">
                Explore our AI Catalog
              </h1>
              <p className=" text-lg text-gray-900 dark:text-gray-300 max-w-2xl mx-auto! text-center!">
                Discover the most effective AI assistants and tools for
                improving your workflow and productivity.
              </p>
            </div>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}

export default hero;
