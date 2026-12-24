import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/feature/Navbar";
import Footer from "@/components/feature/Footer";
import { BougainvilleaCorner, PetalScatter } from "@/components/base/BougainvilleaDecor";
import { useApi } from "@/hooks/useApi";
import type { Dish } from "@/types/content";

const preferredCategories = [
  "Chef's Signature",
  "Community Favourites",
  "Seasonal Specials",
  "Coffee Collection",
  "Sweet Endings",
];

function DishMeta({ dish, light = false }: { dish: Dish; light?: boolean }) {
  const facts = [
    dish.prepTime && { icon: "ri-time-line", label: `Prep ${dish.prepTime}` },
    dish.cookTime && { icon: "ri-fire-line", label: `Cook ${dish.cookTime}` },
    dish.serves && { icon: "ri-group-line", label: `Serves ${dish.serves}` },
  ].filter(Boolean) as { icon: string; label: string }[];
  if (facts.length === 0) return null;
  return (
    <div className={`flex flex-wrap gap-x-4 gap-y-1 font-body text-xs ${light ? "text-background-300" : "text-foreground-500"}`}>
      {facts.map((fact) => (
        <span key={fact.label} className="inline-flex items-center gap-1">
          <i className={fact.icon} />
          {fact.label}
        </span>
      ))}
    </div>
  );
}

function DishCard({ dish }: { dish: Dish }) {
  return (
    <Link
      to={`/dish/${dish.slug}`}
      className="group flex flex-col bg-background-100 rounded-2xl overflow-hidden border border-background-200/40 hover:border-primary-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary-900/5 transition-all duration-300"
    >
      <div className="relative h-72 md:h-80 overflow-hidden">
        <img
          src={dish.image}
          alt={dish.name}
          loading="lazy"
          className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-950/40 via-transparent to-transparent" />
        <span className="absolute top-4 left-4 bg-background-50/90 backdrop-blur-sm text-primary-600 text-xs font-body uppercase tracking-wider px-3 py-1.5 rounded-full">
          {dish.category}
        </span>
        {dish.price && (
          <span className="absolute top-4 right-4 bg-primary-800/90 backdrop-blur-sm text-background-50 text-sm font-body font-semibold px-3 py-1 rounded-full">
            {dish.price}
          </span>
        )}
        {dish.origin && (
          <span className="absolute bottom-4 left-4 inline-flex items-center gap-1 text-background-50 text-sm font-body">
            <i className="ri-map-pin-line" />
            {dish.origin}
          </span>
        )}
      </div>
      <div className="p-5 md:p-6 flex-1 flex flex-col">
        <h3 className="font-display text-xl md:text-2xl text-primary-800 mb-1 group-hover:text-primary-600 transition-colors">
          {dish.name}
        </h3>
        {dish.tagline && (
          <p className="font-body text-foreground-500 text-base italic mb-3">{dish.tagline}</p>
        )}
        <p className="font-body text-foreground-600 text-sm leading-relaxed mb-4 line-clamp-2 flex-1">
          {dish.story}
        </p>
        {dish.dietary.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {dish.dietary.map((tag) => (
              <span
                key={tag}
                className="font-body text-xs text-primary-700 bg-primary-50 border border-primary-100 px-2.5 py-0.5 rounded-full"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
        <div className="flex items-center justify-between gap-3 mt-auto pt-3 border-t border-background-200/60">
          <DishMeta dish={dish} />
          <span className="font-body text-sm text-accent-600 inline-flex items-center gap-1 ml-auto shrink-0">
            Read story
            <i className="ri-arrow-right-line transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </Link>
  );
}

function FeaturedDish({ dish }: { dish: Dish }) {
  return (
    <Link
      to={`/dish/${dish.slug}`}
      className="group grid grid-cols-1 lg:grid-cols-5 bg-primary-700 rounded-3xl overflow-hidden mb-12 md:mb-16"
    >
      <div className="relative lg:col-span-3 h-72 md:h-96 lg:h-[480px] overflow-hidden">
        <img
          src={dish.image}
          alt={dish.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>
      <div className="lg:col-span-2 p-7 md:p-10 lg:p-12 flex flex-col justify-center">
        <p className="font-body text-xs uppercase tracking-[0.2em] text-secondary-300 mb-4 inline-flex items-center gap-2">
          <i className="ri-star-smile-line" />
          Featured plate &middot; {dish.category}
        </p>
        <h2 className="font-display text-3xl md:text-4xl text-background-50 leading-tight mb-2">
          {dish.name}
        </h2>
        {dish.tagline && (
          <p className="font-body text-xl text-secondary-200 italic mb-5">{dish.tagline}</p>
        )}
        <p className="font-body text-background-200 text-base leading-relaxed mb-6 line-clamp-4">
          {dish.story}
        </p>
        <div className="mb-8">
          <DishMeta dish={dish} light />
        </div>
        <span className="inline-flex w-fit items-center gap-2 bg-background-50 text-primary-700 font-body text-sm font-medium px-6 py-3 rounded-full group-hover:bg-secondary-100 transition-colors">
          Discover the story
          <i className="ri-arrow-right-line" />
        </span>
      </div>
    </Link>
  );
}

export default function TheTablePage() {
  const [activeSection, setActiveSection] = useState("all");
  const result = useApi<Dish[]>("/api/dishes");
  const dishes = useMemo(() => result.data ?? [], [result.data]);

  const categories = useMemo(() => {
    const present = new Set(dishes.map((dish) => dish.category));
    return [
      ...preferredCategories.filter((category) => present.has(category)),
      ...[...present].filter((category) => !preferredCategories.includes(category)).sort(),
    ];
  }, [dishes]);

  const featured = activeSection === "all" ? dishes.find((dish) => dish.featured) : undefined;
  const filtered = dishes.filter(
    (dish) =>
      dish.id !== featured?.id &&
      (activeSection === "all" || dish.category === activeSection),
  );

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background-50">
        {/* Hero */}
        <section className="relative h-[50vh] md:h-[55vh] flex items-center overflow-hidden">
          <div className="absolute inset-0">
            <img
              src="https://readdy.ai/api/search-image?query=Elegant%20continental%20dining%20table%20set%20with%20wine%20glasses%2C%20candles%2C%20fine%20cutlery%2C%20warm%20ambient%20lighting%2C%20rustic%20wooden%20table%2C%20editorial%20hospitality%20photography%20style%2C%20romantic%20intimate%20atmosphere%2C%20no%20people%2C%20European%20charm&width=1920&height=900&seq=table-hero&orientation=landscape"
              alt="Plate Stories"
              className="w-full h-full object-cover object-top"
            />
            <div className="absolute inset-0 bg-primary-950/50" />
          </div>
          <div className="relative z-10 px-5 md:px-10 lg:px-14 pt-20">
            <div className="max-w-4xl">
              <p className="font-body text-xs uppercase tracking-widest text-secondary-300 mb-3">
                Plate Stories
              </p>
              <h1 className="font-display text-4xl md:text-5xl lg:text-6xl text-background-50 leading-[1.1] mb-4">
                Every Dish Has{" "}
                <span className="italic font-normal">A Story</span>
              </h1>
              <p className="font-body text-background-200 text-base md:text-lg max-w-xl leading-relaxed">
                Explore our continental offerings through the lens of their origins, the people who created them, how they travelled around the world and the conversations they inspire.
              </p>
            </div>
          </div>
        </section>

        {/* Section Filter */}
        {categories.length > 0 && (
          <section className="sticky top-[72px] z-40 bg-background-50/95 backdrop-blur-md border-b border-background-200/50 px-5 md:px-10 lg:px-14 py-4">
            <div className="max-w-7xl mx-auto">
              <div className="flex gap-2 md:gap-3 overflow-x-auto pb-1">
                {[{ key: "all", label: "All Stories" }, ...categories.map((c) => ({ key: c, label: c }))].map((sec) => (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() => setActiveSection(sec.key)}
                    className={`font-body text-sm px-4 md:px-5 py-2 rounded-full border whitespace-nowrap transition-all duration-300 shrink-0 ${
                      activeSection === sec.key
                        ? "bg-primary-800 text-background-50 border-primary-800"
                        : "bg-background-50 text-foreground-600 border-background-200/60 hover:border-primary-300 hover:text-primary-600"
                    }`}
                  >
                    {sec.label}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Dish Grid */}
        <section className="relative px-5 md:px-10 lg:px-14 py-12 md:py-16 pb-20 md:pb-28 overflow-hidden">
          <BougainvilleaCorner position="top-right" size="md" opacity={0.35} />
          <PetalScatter count={5} />
          <div className="relative max-w-7xl mx-auto">
            {result.status === "loading" && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8" aria-busy="true">
                {Array.from({ length: 6 }, (_, index) => (
                  <div key={index} className="rounded-2xl overflow-hidden bg-background-100 animate-pulse">
                    <div className="h-72 bg-background-200" />
                    <div className="p-6 space-y-3">
                      <div className="h-5 w-2/3 rounded bg-background-200" />
                      <div className="h-4 w-1/2 rounded bg-background-200" />
                      <div className="h-4 w-full rounded bg-background-200" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {result.status === "error" && (
              <div role="alert" className="text-center py-20">
                <i className="ri-restaurant-line text-4xl text-accent-400" />
                <p className="font-body text-foreground-600 text-lg mt-3 mb-5">
                  We couldn't bring the plates out just now: {result.error}
                </p>
                <button
                  type="button"
                  onClick={result.reload}
                  className="font-body text-sm px-6 py-2.5 rounded-full bg-primary-700 text-background-50 hover:bg-primary-600 transition-colors"
                >
                  Try again
                </button>
              </div>
            )}

            {result.status === "success" && (
              <>
                {featured && <FeaturedDish dish={featured} />}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                  {filtered.map((dish) => (
                    <DishCard key={dish.id} dish={dish} />
                  ))}
                </div>
                {filtered.length === 0 && !featured && (
                  <div className="text-center py-20">
                    <i className="ri-restaurant-2-line text-4xl text-accent-400" />
                    <p className="font-body text-foreground-500 text-lg mt-3">
                      New plate stories are simmering in the kitchen. Check back soon.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
