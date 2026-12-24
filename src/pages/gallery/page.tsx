import { useMemo, useState } from "react";
import Navbar from "@/components/feature/Navbar";
import Footer from "@/components/feature/Footer";
import Lightbox from "@/components/feature/Lightbox";
import { useApi } from "@/hooks/useApi";
import type { GalleryData } from "@/types/content";
import { BougainvilleaCorner, PetalScatter } from "@/components/base/BougainvilleaDecor";

const skeletonHeights = ["h-64", "h-48", "h-80", "h-56", "h-72", "h-44", "h-60", "h-52"];

export default function GalleryPage() {
  const gallery = useApi<GalleryData>("/api/gallery");
  const [activeCategory, setActiveCategory] = useState("All");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const categories = gallery.data?.categories || [];
  const filtered = useMemo(() => {
    const items = gallery.data?.items || [];
    return activeCategory === "All"
      ? items
      : items.filter((item) => item.category === activeCategory);
  }, [gallery.data, activeCategory]);

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background-50">
        {/* Hero */}
        <section className="pt-28 md:pt-32 pb-12 md:pb-16 px-5 md:px-10 lg:px-14">
          <div className="max-w-7xl mx-auto">
            <p className="font-body text-xs uppercase tracking-widest text-accent-600 mb-3">
              Visual Stories
            </p>
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl text-primary-800 leading-[1.1] mb-4">
              Moments In
              <br />
              <span className="italic font-normal">The Frame</span>
            </h1>
            <p className="font-body text-foreground-600 text-base md:text-lg max-w-xl leading-relaxed">
              Moments, food, people, and spaces — captured in the warm light of
              the Courtyard.
            </p>
          </div>
        </section>

        {/* Category Filter */}
        {categories.length > 0 && (
          <section className="px-5 md:px-10 lg:px-14 pb-8 md:pb-12">
            <div className="max-w-7xl mx-auto">
              <div className="flex gap-2 md:gap-3 overflow-x-auto pb-1 md:flex-wrap">
                {["All", ...categories.map((category) => category.name)].map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={activeCategory === name}
                    onClick={() => setActiveCategory(name)}
                    className={`font-body text-sm px-4 md:px-5 py-2 rounded-full border transition-all duration-300 whitespace-nowrap shrink-0 ${
                      activeCategory === name
                        ? "bg-primary-800 text-background-50 border-primary-800"
                        : "bg-background-50 text-foreground-600 border-background-200/60 hover:border-primary-300 hover:text-primary-600"
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Masonry Grid */}
        <section className="relative px-5 md:px-10 lg:px-14 pb-20 md:pb-28 overflow-hidden">
          <BougainvilleaCorner position="top-right" size="md" opacity={0.35} />
          <PetalScatter count={5} />
          <div className="relative max-w-7xl mx-auto">
            {gallery.status === "loading" && (
              <div className="columns-2 md:columns-3 lg:columns-4 gap-3 md:gap-4">
                {skeletonHeights.map((height, index) => (
                  <div
                    key={index}
                    className={`${height} mb-3 md:mb-4 break-inside-avoid rounded-xl bg-background-200/70 animate-pulse`}
                  />
                ))}
              </div>
            )}

            {gallery.status === "error" && (
              <div role="alert" className="text-center py-20">
                <p className="font-body text-foreground-600 text-lg mb-4">
                  We couldn't load the gallery right now.
                </p>
                <button
                  type="button"
                  onClick={gallery.reload}
                  className="font-body text-sm text-primary-700 underline"
                >
                  Try again
                </button>
              </div>
            )}

            {gallery.status === "success" && (
              <div className="columns-2 md:columns-3 lg:columns-4 gap-3 md:gap-4">
                {filtered.map((item, index) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setLightboxIndex(index)}
                    className="group relative block w-full mb-3 md:mb-4 break-inside-avoid overflow-hidden rounded-xl bg-background-200 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  >
                    <img
                      src={item.image}
                      alt={item.title || item.category || "Gallery image"}
                      loading="lazy"
                      className="w-full h-auto block transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-primary-950/70 via-primary-950/10 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300" />
                    <div className="absolute bottom-0 left-0 right-0 p-3 md:p-4 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 transition-all duration-300">
                      {item.category && (
                        <span className="font-body text-xs uppercase tracking-wider text-secondary-300 mb-1 block">
                          {item.category}
                        </span>
                      )}
                      {item.title && (
                        <h3 className="font-display text-sm md:text-base text-background-50">
                          {item.title}
                        </h3>
                      )}
                    </div>
                    <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-background-50/85 text-primary-700 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                      <i className="ri-zoom-in-line" />
                    </span>
                  </button>
                ))}
              </div>
            )}

            {gallery.status === "success" && filtered.length === 0 && (
              <div className="text-center py-20">
                <i className="ri-image-line text-4xl text-foreground-300 mb-3 block" />
                <p className="font-body text-foreground-500 text-lg">
                  No images in this category yet.
                </p>
              </div>
            )}
          </div>
        </section>
      </main>

      {lightboxIndex !== null && filtered[lightboxIndex] && (
        <Lightbox
          items={filtered}
          index={lightboxIndex}
          onChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}

      <Footer />
    </>
  );
}
