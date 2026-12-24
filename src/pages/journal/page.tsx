import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "@/components/feature/Navbar";
import Footer from "@/components/feature/Footer";
import AuthorAvatar from "@/components/feature/AuthorAvatar";
import { formatStoryDate, readingTimeFor } from "@/components/feature/storyMeta";
import { usePublicArticles } from "@/hooks/usePublicArticles";
import { BougainvilleaCorner, PetalScatter } from "@/components/base/BougainvilleaDecor";
import type { Article } from "@/types/article";

const preferredCategories = [
  "Food Stories",
  "Continental Culture",
  "Chef Diaries",
  "Travel & Taste",
  "Community Voices",
];

function StoryCard({ article }: { article: Article }) {
  return (
    <Link
      to={`/journal/${article.slug}`}
      className="group flex flex-col bg-background-100 rounded-2xl overflow-hidden border border-background-200/40 hover:border-primary-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-primary-900/5 transition-all duration-300"
    >
      <div className="relative h-56 md:h-60 overflow-hidden">
        <img
          src={article.image}
          alt={article.title}
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <span className="absolute top-4 left-4 bg-background-50/90 backdrop-blur-sm text-accent-600 text-xs font-body uppercase tracking-wider px-3 py-1.5 rounded-full">
          {article.category}
        </span>
      </div>
      <div className="p-5 md:p-6 flex-1 flex flex-col">
        <p className="font-body text-xs text-foreground-400 mb-2 flex items-center gap-2">
          <span>{formatStoryDate(article.createdAt)}</span>
          <span className="w-1 h-1 rounded-full bg-foreground-300" />
          <span>{readingTimeFor(article)}</span>
        </p>
        <h3 className="font-display text-xl text-primary-800 mb-2 group-hover:text-primary-600 transition-colors line-clamp-2 leading-snug">
          {article.title}
        </h3>
        <p className="font-body text-foreground-600 text-base leading-relaxed mb-5 line-clamp-3 flex-1">
          {article.excerpt}
        </p>
        <div className="flex items-center gap-3 pt-4 border-t border-background-200/60">
          <AuthorAvatar name={article.author} image={article.authorImage} className="w-8 h-8 text-xs" />
          <span className="font-body text-foreground-600 text-sm">{article.author}</span>
          <i className="ri-arrow-right-up-line ml-auto text-accent-500 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </div>
      </div>
    </Link>
  );
}

export default function JournalPage() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [query, setQuery] = useState("");
  const articleResult = usePublicArticles();
  const articles = useMemo(() => articleResult.data ?? [], [articleResult.data]);

  const categories = useMemo(() => {
    const present = new Set(articles.map((article) => article.category));
    return [
      "All",
      ...preferredCategories.filter((category) => present.has(category)),
      ...[...present].filter((category) => !preferredCategories.includes(category)).sort(),
    ];
  }, [articles]);

  const search = query.trim().toLowerCase();
  const featured = articles.find((a) => a.featured) ?? articles[0];
  const showFeatured = Boolean(featured) && activeCategory === "All" && !search;
  const filtered = articles.filter(
    (article) =>
      (!showFeatured || article.id !== featured?.id) &&
      (activeCategory === "All" || article.category === activeCategory) &&
      (!search ||
        article.title.toLowerCase().includes(search) ||
        article.excerpt.toLowerCase().includes(search)),
  );

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background-50">
        {/* Hero */}
        <section className="pt-28 md:pt-32 pb-10 md:pb-12 px-5 md:px-10 lg:px-14">
          <div className="max-w-7xl mx-auto flex flex-col lg:flex-row lg:items-end lg:justify-between gap-8">
            <div>
              <p className="font-body text-xs uppercase tracking-widest text-accent-600 mb-3">
                Flavor Files
              </p>
              <h1 className="font-display text-4xl md:text-5xl lg:text-6xl text-primary-800 leading-[1.1] mb-4">
                Stories of Continental
                <br />
                <span className="italic font-normal">Food &amp; Culture</span>
              </h1>
              <p className="font-body text-foreground-600 text-base md:text-lg max-w-xl leading-relaxed">
                Dive into the narratives behind our dishes, the cultures that shaped
                them, and the conversations they inspire.
              </p>
            </div>
            <label className="relative w-full lg:w-80 shrink-0">
              <span className="sr-only">Search stories</span>
              <i className="ri-search-line absolute left-4 top-1/2 -translate-y-1/2 text-foreground-400" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search stories…"
                className="w-full font-body text-base bg-background-100 border border-background-200 rounded-full pl-11 pr-4 py-3 text-foreground-800 placeholder:text-foreground-400 focus:outline-none focus:border-primary-400 focus:bg-background-50 transition-colors"
              />
            </label>
          </div>
        </section>

        {/* Category Filter */}
        {categories.length > 1 && (
          <section className="px-5 md:px-10 lg:px-14 pb-8 md:pb-12">
            <div className="max-w-7xl mx-auto">
              <div className="flex gap-2 md:gap-3 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`font-body text-sm px-4 md:px-5 py-2 rounded-full border transition-all duration-300 whitespace-nowrap shrink-0 ${
                      activeCategory === cat
                        ? "bg-primary-800 text-background-50 border-primary-800"
                        : "bg-background-50 text-foreground-600 border-background-200/60 hover:border-primary-300 hover:text-primary-600"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {articleResult.status === "error" && (
          <p role="alert" className="px-5 pb-12 text-center font-body text-lg text-red-700">
            Unable to load stories: {articleResult.error}
          </p>
        )}

        {articleResult.status === "loading" && (
          <section className="px-5 md:px-10 lg:px-14 pb-20" aria-busy="true">
            <div className="max-w-7xl mx-auto space-y-8 animate-pulse">
              <div className="h-80 md:h-[420px] rounded-3xl bg-background-200" />
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[0, 1, 2].map((index) => (
                  <div key={index} className="h-80 rounded-2xl bg-background-200" />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Featured Article */}
        {showFeatured && featured && (
          <section className="relative px-5 md:px-10 lg:px-14 pb-12 md:pb-16 overflow-hidden">
            <BougainvilleaCorner position="top-left" size="md" opacity={0.35} />
            <PetalScatter count={5} />
            <div className="relative max-w-7xl mx-auto">
              <Link
                to={`/journal/${featured.slug}`}
                className="group relative block rounded-3xl overflow-hidden h-[460px] md:h-[520px]"
              >
                <img
                  src={featured.image}
                  alt={featured.title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-primary-950/90 via-primary-950/40 to-transparent md:bg-gradient-to-r md:from-primary-950/85 md:via-primary-950/50 md:to-transparent" />
                <div className="relative h-full flex flex-col justify-end md:justify-center p-6 md:p-12 lg:p-16 max-w-2xl">
                  <span className="inline-flex items-center gap-2 bg-secondary-400/25 backdrop-blur-sm text-secondary-100 text-xs font-body uppercase tracking-wider px-3 py-1.5 rounded-full mb-5 w-fit">
                    <i className="ri-bookmark-line" />
                    Featured &middot; {featured.category}
                  </span>
                  <h2 className="font-display text-3xl md:text-4xl lg:text-5xl text-background-50 mb-4 leading-tight">
                    {featured.title}
                  </h2>
                  <p className="font-body text-background-200 text-base md:text-lg leading-relaxed mb-6 line-clamp-3">
                    {featured.excerpt}
                  </p>
                  <div className="flex items-center gap-3">
                    <AuthorAvatar name={featured.author} image={featured.authorImage} />
                    <div>
                      <p className="font-body text-background-100 text-sm font-medium">{featured.author}</p>
                      <p className="font-body text-background-400 text-xs">
                        {formatStoryDate(featured.createdAt)} &middot; {readingTimeFor(featured)}
                      </p>
                    </div>
                    <span className="hidden sm:inline-flex ml-6 items-center gap-2 bg-background-50 text-primary-700 font-body text-sm px-5 py-2.5 rounded-full group-hover:bg-secondary-100 transition-colors">
                      Read story <i className="ri-arrow-right-line" />
                    </span>
                  </div>
                </div>
              </Link>
            </div>
          </section>
        )}

        {/* Article Grid */}
        {articleResult.status === "success" && (
          <section className="relative px-5 md:px-10 lg:px-14 pb-20 md:pb-28 overflow-hidden">
            <BougainvilleaCorner position="top-right" size="md" opacity={0.35} />
            <PetalScatter count={5} />
            <div className="relative max-w-7xl mx-auto">
              {search && (
                <p className="font-body text-foreground-500 mb-6">
                  {filtered.length} {filtered.length === 1 ? "story" : "stories"} matching &ldquo;{query.trim()}&rdquo;
                </p>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
                {filtered.map((article) => (
                  <StoryCard key={article.id} article={article} />
                ))}
              </div>

              {filtered.length === 0 && !showFeatured && (
                <div className="text-center py-20">
                  <i className="ri-book-open-line text-4xl text-accent-400" />
                  <p className="font-body text-foreground-500 text-lg mt-3">
                    {search ? "No stories match your search." : "No stories found in this category yet."}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Newsletter CTA */}
        <section className="px-5 md:px-10 lg:px-14 pb-20 md:pb-28">
          <div className="max-w-7xl mx-auto bg-primary-600 rounded-2xl p-8 md:p-12 lg:p-16 text-center">
            <h2 className="font-display text-2xl md:text-3xl lg:text-4xl text-background-50 mb-4">
              Never Miss a Story
            </h2>
            <p className="font-body text-background-300 text-sm md:text-base max-w-md mx-auto mb-8 leading-relaxed">
              Subscribe to Flavor Files and receive weekly stories
              about continental food, culture, and community.
            </p>
            <Link
              to="/"
              className="inline-flex items-center justify-center gap-2 bg-background-50 text-primary-600 font-body text-sm px-8 py-3.5 rounded-full hover:bg-secondary-100 transition-colors duration-300 whitespace-nowrap"
            >
              Subscribe Now
              <i className="ri-arrow-right-line" />
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
