import CatalogHero from "../tools/hero";
import CatalogContent from "./content";
import CatalogMargin from "../tools/margin";

function catalog() {

  return (
    <>
      <section id="/catalog">
        <title>EquiVerseAI - Tools Catalog</title>
        <CatalogHero />
          <CatalogContent  />
        <CatalogMargin />
      </section>
    </>
  );
}

export default catalog;
