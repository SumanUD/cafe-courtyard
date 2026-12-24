import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "@/components/feature/Navbar";
import Footer from "@/components/feature/Footer";
import { BougainvilleaCorner, PetalScatter } from "@/components/base/BougainvilleaDecor";
import { useApi } from "@/hooks/useApi";
import { usePublicArticles } from "@/hooks/usePublicArticles";
import type { Dish } from "@/types/content";

function SpiceLevel({ level }: { level: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`Spice level ${level} of 3`}>
      {[1, 2, 3].map((value) => (
        <i
          key={value}
          className={`ri-fire-fill text-base ${value <= level ? "text-accent-500" : "text-background-300"}`}
        />
      ))}
    </span>
  );
}

function Lightbox({
  images,
  index,
  name,
  onChange,
  onClose,
}: {
  images: string[];
  index: number;
  name: string;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onChange((index + 1) % images.length);
      if (event.key === "ArrowLeft") onChange((index - 1 + images.length) % images.length);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [images.length, index, onChange, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${name} photo ${index + 1} of ${images.length}`}
      className="fixed inset-0 z-[60] bg-primary-950/95 backdrop-blur-sm flex items-center justify-center p-4 md:p-10"
      onClick={onClose}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute top-4 right-4 w-11 h-11 rounded-full bg-background-50/10 text-background-50 hover:bg-background-50/20 flex items-center justify-center"
      >
        <i className="ri-close-line text-2xl" />
      </button>
      {images.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={(event) => {
              event.stopPropagation();
              onChange((index - 1 + images.length) % images.length);
            }}
            className="absolute left-3 md:left-6 w-11 h-11 rounded-full bg-background-50/10 text-background-50 hover:bg-background-50/20 flex items-center justify-center"
          >
            <i className="ri-arrow-left-s-line text-2xl" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={(event) => {
              event.stopPropagation();
              onChange((index + 1) % images.length);
            }}
            className="absolute right-3 md:right-6 w-11 h-11 rounded-full bg-background-50/10 text-background-50 hover:bg-background-50/20 flex items-center justify-center"
          >
            <i className="ri-arrow-right-s-line text-2xl" />
          </button>
        </>
      )}
      <img
        src={images[index]}
        alt={`${name} — photo ${index + 1}`}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[85vh] max-w-full object-contain rounded-xl"
      />
    </div>
  );
}

function SectionHeading({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <h2 className="font-display text-2xl md:text-3xl text-primary-800 mb-6 flex items-center gap-3">
      <i className={`${icon} text-accent-500 text-xl`} />
      {children}
    </h2>
  );
}

function DishNotFound({ message }: { message?: string | null }) {
  return (
    <>
      <Navbar />
      <main className="min-h-screen pt-28 px-5 md:px-10 lg:px-14 bg-background-50">
        <div className="max-w-3xl mx-auto text-center py-20">
          <i className="ri-restaurant-2-line text-5xl text-accent-400" />
          <h1 className="font-display text-3xl md:text-4xl text-primary-800 mt-4 mb-4">
            Dish Not Found
          </h1>
          <p className="font-body text-foreground-600 text-lg mb-8">
            {message && message !== "Dish not found."
              ? message
              : "This dish seems to have left the kitchen. Let us help you find another."}
          </p>
          <Link
            to="/the-table"
            className="inline-flex items-center gap-2 bg-primary-700 text-background-50 font-body text-sm px-6 py-3 rounded-full hover:bg-primary-600 transition-colors"
          >
            <i className="ri-arrow-left-line" />
            Back to Plate Stories
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}

export default function DishDetailPage() {
  const { slug } = useParams();
  const dishResult = useApi<Dish>(slug ? `/api/dishes/${encodeURIComponent(slug)}` : null);
  const allDishes = useApi<Dish[]>("/api/dishes");
  const articlesResult = usePublicArticles();
  const [checked, setChecked] = useState<Set<number>>(new Set());
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const dish = dishResult.data;

  useEffect(() => {
    setChecked(new Set());
    setLightboxIndex(null);
    window.scrollTo({ top: 0 });
  }, [slug]);

  const relatedStory = useMemo(() => {
    if (!dish?.relatedStorySlug) return null;
    return articlesResult.data?.find((a) => a.slug === dish.relatedStorySlug) || null;
  }, [dish, articlesResult.data]);

  const moreDishes = useMemo(() => {
    if (!dish || !allDishes.data) return [];
    const others = allDishes.data.filter((d) => d.id !== dish.id);
    return [
      ...others.filter((d) => d.category === dish.category),
      ...others.filter((d) => d.category !== dish.category),
    ].slice(0, 3);
  }, [dish, allDishes.data]);

  if (!slug || dishResult.status === "error") {
    return <DishNotFound message={dishResult.error} />;
  }

  if (!dish) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-background-50" aria-busy="true">
          <div className="h-[60vh] bg-background-200 animate-pulse" />
          <div className="max-w-3xl mx-auto px-5 py-12 space-y-4 animate-pulse">
            <div className="h-6 w-1/2 rounded bg-background-200" />
            <div className="h-4 w-full rounded bg-background-200" />
            <div className="h-4 w-5/6 rounded bg-background-200" />
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const paragraphs = dish.story.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const facts = [
    dish.prepTime && { icon: "ri-time-line", label: "Prep", value: dish.prepTime },
    dish.cookTime && { icon: "ri-fire-line", label: "Cook", value: dish.cookTime },
    dish.serves && { icon: "ri-group-line", label: "Serves", value: dish.serves },
    dish.difficulty && { icon: "ri-bar-chart-line", label: "Difficulty", value: dish.difficulty },
    dish.spiceLevel > 0 && {
      icon: "ri-leaf-line",
      label: "Spice",
      value: <SpiceLevel level={dish.spiceLevel} />,
    },
    dish.price && { icon: "ri-price-tag-3-line", label: "Price", value: dish.price },
  ].filter(Boolean) as { icon: string; label: string; value: React.ReactNode }[];
  const chefName = dish.chefName || "The Courtyard Kitchen";

  function toggleIngredient(index: number) {
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background-50">
        {/* Hero */}
        <section className="relative h-[70vh] md:h-[80vh] min-h-[480px]">
          <img src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-950/85 via-primary-950/30 to-primary-950/10" />
          <div className="absolute bottom-0 left-0 right-0 px-5 md:px-10 lg:px-14 pb-10 md:pb-16">
            <div className="max-w-5xl mx-auto">
              <nav className="font-body text-sm text-background-300 mb-5 flex items-center gap-2">
                <Link to="/the-table" className="hover:text-background-50 transition-colors">
                  Plate Stories
                </Link>
                <i className="ri-arrow-right-s-line" />
                <span>{dish.category}</span>
              </nav>
              <h1 className="font-display text-4xl md:text-5xl lg:text-7xl text-background-50 leading-[1.05] mb-3 hero-text-shadow-light">
                {dish.name}
              </h1>
              {dish.tagline && (
                <p className="font-body text-xl md:text-2xl text-secondary-200 italic mb-5">
                  {dish.tagline}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2">
                {dish.origin && (
                  <span className="inline-flex items-center gap-1.5 bg-background-50/15 backdrop-blur-sm text-background-50 font-body text-sm px-3.5 py-1.5 rounded-full">
                    <i className="ri-map-pin-line" />
                    {dish.origin}
                  </span>
                )}
                {dish.dietary.map((tag) => (
                  <span
                    key={tag}
                    className="bg-primary-500/30 backdrop-blur-sm text-primary-50 font-body text-sm px-3.5 py-1.5 rounded-full"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Quick facts */}
        {facts.length > 0 && (
          <section className="px-5 md:px-10 lg:px-14 -mt-8 relative z-10">
            <div className="max-w-5xl mx-auto bg-background-50 rounded-2xl shadow-xl shadow-primary-950/10 border border-background-200/60 grid grid-cols-2 sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr divide-x divide-y lg:divide-y-0 divide-background-200/70">
              {facts.map((fact) => (
                <div key={fact.label} className="px-5 py-4 md:py-5 text-center">
                  <p className="font-body text-xs uppercase tracking-widest text-foreground-400 mb-1 inline-flex items-center gap-1">
                    <i className={fact.icon} />
                    {fact.label}
                  </p>
                  <div className="font-display text-lg md:text-xl text-primary-800">{fact.value}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        <article className="relative px-5 md:px-10 lg:px-14 py-14 md:py-20 overflow-hidden">
          <BougainvilleaCorner position="top-right" size="md" opacity={0.25} />
          <PetalScatter count={4} />
          <div className="relative max-w-3xl mx-auto">
            {/* Story */}
            {paragraphs.length > 0 && (
              <section className="mb-14 md:mb-20">
                <p className="font-body text-xs uppercase tracking-widest text-accent-600 mb-4">
                  The Story Behind The Dish
                </p>
                <div className="space-y-5">
                  {paragraphs.map((paragraph, index) => (
                    <p
                      key={index}
                      className={`font-body text-foreground-700 text-lg md:text-xl leading-[1.8] ${
                        index === 0
                          ? "first-letter:font-display first-letter:text-6xl md:first-letter:text-7xl first-letter:float-left first-letter:mr-3 first-letter:mt-1 first-letter:leading-[0.85] first-letter:text-primary-700"
                          : ""
                      }`}
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Gallery */}
          {dish.gallery.length > 0 && (
            <section className="relative max-w-5xl mx-auto mb-14 md:mb-20">
              <div className="flex gap-3 md:gap-4 overflow-x-auto pb-2 snap-x">
                {dish.gallery.map((image, index) => (
                  <button
                    key={image}
                    type="button"
                    onClick={() => setLightboxIndex(index)}
                    className="group relative shrink-0 w-56 md:w-72 h-40 md:h-52 rounded-2xl overflow-hidden snap-start"
                    aria-label={`Open photo ${index + 1}`}
                  >
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <span className="absolute inset-0 bg-primary-950/0 group-hover:bg-primary-950/25 transition-colors flex items-center justify-center">
                      <i className="ri-zoom-in-line text-2xl text-background-50 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <div className="relative max-w-5xl mx-auto">
            {/* Ingredients + Method */}
            {(dish.ingredients.length > 0 || dish.method.length > 0) && (
              <section
                className={`grid grid-cols-1 gap-8 md:gap-12 mb-14 md:mb-20 ${
                  dish.ingredients.length > 0 && dish.method.length > 0 ? "lg:grid-cols-[2fr_3fr]" : "max-w-3xl mx-auto"
                }`}
              >
                {dish.ingredients.length > 0 && (
                  <div className="bg-background-100 rounded-2xl p-6 md:p-8 border border-background-200/40 h-fit lg:sticky lg:top-28">
                    <SectionHeading icon="ri-shopping-basket-2-line">Ingredients</SectionHeading>
                    <ul className="space-y-1">
                      {dish.ingredients.map((ingredient, index) => (
                        <li key={index}>
                          <label className="flex items-start gap-3 py-2 cursor-pointer group">
                            <input
                              type="checkbox"
                              checked={checked.has(index)}
                              onChange={() => toggleIngredient(index)}
                              className="mt-1 h-4 w-4 shrink-0 accent-primary-600"
                            />
                            <span
                              className={`font-body text-base md:text-lg transition-colors ${
                                checked.has(index)
                                  ? "text-foreground-400 line-through"
                                  : "text-foreground-700 group-hover:text-primary-700"
                              }`}
                            >
                              {ingredient}
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                    <p className="font-body text-xs text-foreground-400 mt-4 italic">
                      Tick them off as you gather.
                    </p>
                  </div>
                )}
                {dish.method.length > 0 && (
                  <div>
                    <SectionHeading icon="ri-knife-line">How We Make It</SectionHeading>
                    <ol className="space-y-6">
                      {dish.method.map((step, index) => (
                        <li key={index} className="flex gap-5">
                          <span className="font-display text-xl w-11 h-11 rounded-full bg-primary-700 text-background-50 flex items-center justify-center shrink-0">
                            {index + 1}
                          </span>
                          <p className="font-body text-foreground-700 text-base md:text-lg leading-relaxed pt-2">
                            {step}
                          </p>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </section>
            )}

            {/* Chef notes + pairings */}
            {(dish.chefNotes || dish.pairings.length > 0) && (
              <section className="max-w-3xl mx-auto mb-14 md:mb-20 space-y-10">
                {dish.chefNotes && (
                  <div className="relative bg-primary-700 rounded-3xl p-8 md:p-12 overflow-hidden">
                    <i className="ri-double-quotes-l absolute -top-2 right-6 text-[120px] leading-none text-primary-600" />
                    <p className="relative font-body text-xs uppercase tracking-widest text-secondary-300 mb-4 flex items-center gap-2">
                      <i className="ri-quill-pen-line" />
                      Chef's Notes
                    </p>
                    <p className="relative font-body text-background-100 text-lg md:text-xl leading-relaxed italic mb-6">
                      &ldquo;{dish.chefNotes}&rdquo;
                    </p>
                    <p className="relative font-display text-secondary-200 text-lg">— {chefName}</p>
                  </div>
                )}
                {dish.pairings.length > 0 && (
                  <div>
                    <SectionHeading icon="ri-goblet-line">Pairs Beautifully With</SectionHeading>
                    <div className="flex flex-wrap gap-3">
                      {dish.pairings.map((pairing) => (
                        <span
                          key={pairing}
                          className="bg-secondary-100/70 border border-secondary-200 text-foreground-700 font-body text-base px-5 py-2 rounded-full"
                        >
                          {pairing}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Related Story */}
            {relatedStory && (
              <section className="max-w-3xl mx-auto mb-14 md:mb-20">
                <p className="font-body text-xs uppercase tracking-widest text-accent-600 mb-4">
                  Read the Flavor Files story
                </p>
                <Link
                  to={`/journal/${relatedStory.slug}`}
                  className="group grid grid-cols-1 sm:grid-cols-[200px_1fr] bg-background-100 rounded-2xl overflow-hidden border border-background-200/40 hover:border-primary-200 transition-colors"
                >
                  <div className="h-44 sm:h-full overflow-hidden">
                    <img
                      src={relatedStory.image}
                      alt={relatedStory.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-6">
                    <span className="font-body text-xs uppercase tracking-wider text-accent-600">
                      {relatedStory.category}
                    </span>
                    <h3 className="font-display text-xl text-primary-800 group-hover:text-primary-600 transition-colors mt-1 mb-2">
                      {relatedStory.title}
                    </h3>
                    <p className="font-body text-foreground-500 text-sm line-clamp-2 mb-3">
                      {relatedStory.excerpt}
                    </p>
                    <span className="font-body text-sm text-primary-600 inline-flex items-center gap-1">
                      Read story <i className="ri-arrow-right-line" />
                    </span>
                  </div>
                </Link>
              </section>
            )}
          </div>
        </article>

        {/* CTA */}
        <section className="px-5 md:px-10 lg:px-14 pb-16 md:pb-20">
          <div className="max-w-5xl mx-auto bg-secondary-100 rounded-3xl px-6 py-10 md:p-14 text-center border border-secondary-200">
            <h2 className="font-display text-3xl md:text-4xl text-primary-800 mb-3">
              Taste the story — reserve a table
            </h2>
            <p className="font-body text-foreground-600 text-lg max-w-lg mx-auto mb-7">
              Some stories are best told at the table. Come find {dish.name} at the Courtyard.
            </p>
            <Link
              to="/visit"
              className="inline-flex items-center gap-2 bg-primary-700 text-background-50 font-body text-sm font-medium px-8 py-3.5 rounded-full hover:bg-primary-600 transition-colors"
            >
              Plan your visit
              <i className="ri-arrow-right-line" />
            </Link>
          </div>
        </section>

        {/* More plate stories */}
        {moreDishes.length > 0 && (
          <section className="px-5 md:px-10 lg:px-14 pb-20 md:pb-28">
            <div className="max-w-7xl mx-auto">
              <div className="flex items-end justify-between gap-4 mb-8">
                <h2 className="font-display text-2xl md:text-3xl text-primary-800">
                  More Plate <span className="italic font-normal">Stories</span>
                </h2>
                <Link
                  to="/the-table"
                  className="font-body text-sm text-primary-600 hover:text-primary-500 inline-flex items-center gap-1 shrink-0"
                >
                  View all <i className="ri-arrow-right-line" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {moreDishes.map((other) => (
                  <Link
                    key={other.id}
                    to={`/dish/${other.slug}`}
                    className="group relative h-80 rounded-2xl overflow-hidden"
                  >
                    <img
                      src={other.image}
                      alt={other.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-primary-950/80 via-primary-950/10 to-transparent" />
                    <div className="absolute bottom-0 left-0 right-0 p-5">
                      <span className="font-body text-xs uppercase tracking-wider text-secondary-300">
                        {other.category}
                      </span>
                      <h3 className="font-display text-xl text-background-50">{other.name}</h3>
                      {other.tagline && (
                        <p className="font-body text-sm text-background-300 italic line-clamp-1">
                          {other.tagline}
                        </p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {lightboxIndex !== null && (
        <Lightbox
          images={dish.gallery}
          index={lightboxIndex}
          name={dish.name}
          onChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
      <Footer />
    </>
  );
}
