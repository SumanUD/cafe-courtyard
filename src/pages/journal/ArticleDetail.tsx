import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "@/components/feature/Navbar";
import Footer from "@/components/feature/Footer";
import ArticleContent from "@/components/feature/ArticleContent";
import AuthorAvatar from "@/components/feature/AuthorAvatar";
import { formatStoryDate, readingTimeFor } from "@/components/feature/storyMeta";
import { usePublicArticle, usePublicArticles } from "@/hooks/usePublicArticles";

function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    function update() {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="fixed top-0 left-0 right-0 h-1 z-[60] bg-transparent" aria-hidden="true">
      <div
        className="h-full bg-accent-500 origin-left transition-transform duration-100"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

function ShareBar({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? "" : window.location.href;
  const encodedUrl = encodeURIComponent(url);
  const encodedText = encodeURIComponent(title);
  const links = [
    { label: "WhatsApp", icon: "ri-whatsapp-line", href: `https://wa.me/?text=${encodedText}%20${encodedUrl}` },
    { label: "X", icon: "ri-twitter-x-line", href: `https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}` },
    { label: "Facebook", icon: "ri-facebook-circle-line", href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}` },
  ];

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="font-body text-xs uppercase tracking-widest text-foreground-400 mr-1">Share</span>
      <button
        type="button"
        onClick={copyLink}
        className="inline-flex items-center gap-1.5 font-body text-sm px-4 py-2 rounded-full border border-background-300 text-foreground-700 hover:border-primary-400 hover:text-primary-700 transition-colors"
      >
        <i className={copied ? "ri-check-line text-primary-600" : "ri-link"} />
        {copied ? "Link copied" : "Copy link"}
      </button>
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share on ${link.label}`}
          className="w-10 h-10 rounded-full border border-background-300 text-foreground-600 hover:border-primary-400 hover:text-primary-700 flex items-center justify-center transition-colors"
        >
          <i className={`${link.icon} text-lg`} />
        </a>
      ))}
    </div>
  );
}

export default function ArticleDetailPage() {
  const { slug } = useParams();
  const articleResult = usePublicArticle(slug);
  const articlesResult = usePublicArticles();
  const article = articleResult.data;

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [slug]);

  const related = useMemo(() => {
    if (!article || !articlesResult.data) return [];
    const others = articlesResult.data.filter((a) => a.id !== article.id);
    return [
      ...others.filter((a) => a.category === article.category),
      ...others.filter((a) => a.category !== article.category),
    ].slice(0, 3);
  }, [article, articlesResult.data]);

  if (articleResult.status === "loading") {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-background-50" aria-busy="true">
          <div className="h-[60vh] bg-background-200 animate-pulse" />
          <div className="max-w-3xl mx-auto px-5 py-12 space-y-4 animate-pulse">
            <div className="h-6 w-2/3 rounded bg-background-200" />
            <div className="h-4 w-full rounded bg-background-200" />
            <div className="h-4 w-5/6 rounded bg-background-200" />
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!article) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen pt-28 px-5 md:px-10 lg:px-14 bg-background-50">
          <div className="max-w-3xl mx-auto text-center py-20">
            <i className="ri-book-open-line text-5xl text-accent-400" />
            <h1 className="font-display text-3xl md:text-4xl text-primary-800 mt-4 mb-4">
              Story Not Found
            </h1>
            <p className="font-body text-foreground-600 text-lg mb-8">
              This story seems to have wandered off. Let us help you find another.
            </p>
            <Link
              to="/journal"
              className="inline-flex items-center gap-2 bg-primary-700 text-background-50 font-body text-sm px-6 py-3 rounded-full hover:bg-primary-600 transition-colors"
            >
              <i className="ri-arrow-left-line" />
              Back to Flavor Files
            </Link>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const date = formatStoryDate(article.createdAt);
  const readingTime = readingTimeFor(article);

  return (
    <>
      <ReadingProgress />
      <Navbar />
      <main className="min-h-screen bg-background-50">
        {/* Hero */}
        <header className="relative h-[65vh] md:h-[75vh] min-h-[460px]">
          <img src={article.image} alt={article.title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-primary-950/90 via-primary-950/35 to-primary-950/10" />
          <div className="absolute bottom-0 left-0 right-0 px-5 md:px-10 lg:px-14 pb-10 md:pb-16">
            <div className="max-w-4xl mx-auto">
              <nav className="font-body text-sm text-background-300 mb-5 flex items-center gap-2">
                <Link to="/journal" className="hover:text-background-50 transition-colors">
                  Flavor Files
                </Link>
                <i className="ri-arrow-right-s-line" />
                <span>{article.category}</span>
              </nav>
              <h1 className="font-display text-3xl md:text-5xl lg:text-6xl text-background-50 leading-[1.08] mb-6 hero-text-shadow-light">
                {article.title}
              </h1>
              <div className="flex items-center gap-4">
                <AuthorAvatar
                  name={article.author}
                  image={article.authorImage}
                  className="w-12 h-12 text-base border-2 border-background-50/30"
                />
                <div>
                  <p className="font-body text-background-100 text-base font-medium">{article.author}</p>
                  <p className="font-body text-background-300 text-sm flex items-center gap-2">
                    {date && <span>{date}</span>}
                    {date && <span className="w-1 h-1 rounded-full bg-background-400" />}
                    <span className="inline-flex items-center gap-1">
                      <i className="ri-time-line" /> {readingTime}
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Article Content */}
        <article className="px-5 md:px-10 lg:px-14 py-12 md:py-20">
          <div className="max-w-3xl mx-auto">
            <div className="pb-8 mb-10 md:mb-14 border-b border-background-200">
              <ShareBar title={article.title} />
            </div>

            <p className="font-body text-xl md:text-2xl text-foreground-600 leading-relaxed italic mb-10 md:mb-14 border-l-2 border-secondary-400 pl-6">
              {article.excerpt}
            </p>

            <ArticleContent content={article.content} />

            {/* Author box */}
            <div className="mt-16 md:mt-20 pt-10 border-t border-background-200 flex flex-col sm:flex-row sm:items-center gap-5">
              <AuthorAvatar name={article.author} image={article.authorImage} className="w-16 h-16 text-xl" />
              <div className="flex-1">
                <p className="font-body text-xs uppercase tracking-widest text-foreground-400 mb-1">Written by</p>
                <p className="font-display text-xl text-primary-800">{article.author}</p>
                <p className="font-body text-foreground-500 text-sm">
                  Published in {article.category}
                  {date ? ` on ${date}` : ""}
                </p>
              </div>
              <ShareBar title={article.title} />
            </div>

            {/* Discussion Prompt */}
            <div className="mt-12 p-6 md:p-8 bg-primary-600 rounded-2xl">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-accent-500/20 flex items-center justify-center shrink-0">
                  <i className="ri-chat-1-line text-accent-300 text-lg" />
                </div>
                <div>
                  <h3 className="font-display text-lg md:text-xl text-background-50 mb-2">
                    Join the Conversation
                  </h3>
                  <p className="font-body text-background-300 text-sm md:text-base leading-relaxed mb-4">
                    What did this story make you think about? Share your thoughts
                    with the Courtyard community.
                  </p>
                  <Link
                    to="/community"
                    className="inline-flex items-center gap-2 text-secondary-300 font-body text-sm hover:text-secondary-200 transition-colors"
                  >
                    Go to The Circle
                    <i className="ri-arrow-right-line" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* Related Stories */}
        {related.length > 0 && (
          <section className="px-5 md:px-10 lg:px-14 pb-20 md:pb-28 bg-background-100">
            <div className="max-w-7xl mx-auto pt-12 md:pt-16">
              <div className="flex items-end justify-between gap-4 mb-8 md:mb-12">
                <h2 className="font-display text-2xl md:text-3xl text-primary-800">
                  Keep <span className="italic font-normal">Reading</span>
                </h2>
                <Link
                  to="/journal"
                  className="font-body text-sm text-primary-600 hover:text-primary-500 inline-flex items-center gap-1 shrink-0"
                >
                  All stories <i className="ri-arrow-right-line" />
                </Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
                {related.map((rel) => (
                  <Link
                    key={rel.id}
                    to={`/journal/${rel.slug}`}
                    className="group flex flex-col bg-background-50 rounded-2xl overflow-hidden border border-background-200/40 hover:border-primary-200 transition-colors"
                  >
                    <div className="h-48 overflow-hidden">
                      <img
                        src={rel.image}
                        alt={rel.title}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <span className="text-accent-600 text-xs font-body uppercase tracking-wider mb-1">
                        {rel.category}
                      </span>
                      <h3 className="font-display text-lg text-primary-800 group-hover:text-primary-600 transition-colors line-clamp-2 mb-2">
                        {rel.title}
                      </h3>
                      <span className="font-body text-foreground-400 text-xs mt-auto">
                        {formatStoryDate(rel.createdAt)} &middot; {readingTimeFor(rel)}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />
    </>
  );
}
