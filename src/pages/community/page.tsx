import { useSearchParams } from "react-router-dom";
import Navbar from "@/components/feature/Navbar";
import Footer from "@/components/feature/Footer";
import ConversationBoard from "@/components/feature/ConversationBoard";
import FoodPoll from "@/components/feature/FoodPoll";
import { featuredConversation } from "@/mocks/community";
import { useApi } from "@/hooks/useApi";
import type { Discussion } from "@/types/content";
import { BougainvilleaCorner, PetalScatter } from "@/components/base/BougainvilleaDecor";

export default function CommunityPage() {
  const discussions = useApi<Discussion[]>("/api/discussions");
  const [searchParams, setSearchParams] = useSearchParams();
  const list = discussions.data || [];
  const weekly = list.find((discussion) => discussion.isFeatured);
  const selectedId = searchParams.get("topic");

  function selectTopic(id: string, scroll = false) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        next.set("topic", id);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
    if (scroll) {
      document.getElementById("conversations")?.scrollIntoView({ behavior: "smooth" });
    }
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-background-50">
        {/* Hero */}
        <section className="pt-28 md:pt-32 pb-12 md:pb-16 px-5 md:px-10 lg:px-14">
          <div className="max-w-7xl mx-auto">
            <p className="font-body text-xs uppercase tracking-widest text-accent-600 mb-3">
              The Circle
            </p>
            <h1 className="font-display text-4xl md:text-5xl lg:text-6xl text-primary-800 leading-[1.1] mb-4">
              Where Food
              <br />
              <span className="italic font-normal">Meets Conversation</span>
            </h1>
            <p className="font-body text-foreground-600 text-base md:text-lg max-w-xl leading-relaxed">
              Join the conversation. Share your food stories, ask questions, and
              connect with fellow continental cuisine enthusiasts.
            </p>
          </div>
        </section>

        {/* Featured Conversation */}
        <section className="relative px-5 md:px-10 lg:px-14 pb-12 md:pb-16 overflow-hidden">
          <BougainvilleaCorner position="top-left" size="md" opacity={0.35} />
          <PetalScatter count={5} />
          <div className="max-w-7xl mx-auto">
            <div className="bg-primary-600 rounded-3xl overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-2">
                <div className="relative h-64 md:h-auto md:min-h-[480px]">
                  <img
                    src={featuredConversation.image}
                    alt={featuredConversation.author}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div className="p-8 md:p-12 lg:p-16 flex flex-col justify-center">
                  <p className="font-body text-xs uppercase tracking-widest text-secondary-400 mb-6">
                    The Circle
                  </p>
                  <span className="font-serif-alt text-secondary-500 text-5xl md:text-6xl leading-none mb-6">
                    &ldquo;
                  </span>
                  <blockquote className="font-display text-xl md:text-2xl lg:text-3xl text-background-50 leading-relaxed mb-8">
                    {featuredConversation.quote}
                  </blockquote>
                  <div>
                    <p className="font-body text-background-200 text-sm font-medium">
                      {featuredConversation.author}
                    </p>
                    <p className="font-body text-background-500 text-xs">
                      {featuredConversation.role}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Discussion of the Week */}
        {weekly && (
          <section className="relative px-5 md:px-10 lg:px-14 pb-12 md:pb-16 overflow-hidden">
            <BougainvilleaCorner position="top-right" size="sm" opacity={0.3} />
            <div className="max-w-7xl mx-auto">
              <div className="relative bg-background-100 rounded-3xl border border-background-200/50 overflow-hidden grid md:grid-cols-[1fr_auto]">
                <div className="p-7 md:p-10">
                  <div className="flex items-center gap-3 mb-5">
                    <span className="relative flex w-2.5 h-2.5">
                      <span className="absolute inline-flex h-full w-full rounded-full bg-accent-400 opacity-60 animate-ping" />
                      <span className="relative inline-flex w-2.5 h-2.5 rounded-full bg-accent-500" />
                    </span>
                    <p className="font-body text-xs uppercase tracking-widest text-accent-600 font-semibold">
                      Discussion of the Week
                    </p>
                  </div>
                  <h2 className="font-display text-2xl md:text-3xl lg:text-4xl text-primary-800 leading-tight mb-3">
                    {weekly.title}
                  </h2>
                  {weekly.prompt && (
                    <p className="font-body text-foreground-600 text-base md:text-lg leading-relaxed max-w-3xl mb-6">
                      {weekly.prompt}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      onClick={() => selectTopic(weekly.id, true)}
                      className="inline-flex items-center gap-2 bg-primary-600 text-background-50 font-body text-sm font-medium px-6 py-3 rounded-full hover:bg-primary-500 transition-colors"
                    >
                      {weekly.isOpen ? "Share your thoughts" : "Read the responses"}
                      <i className="ri-arrow-down-line" />
                    </button>
                    <span className="font-body text-sm text-foreground-500 flex items-center gap-1.5">
                      <i className="ri-chat-1-line" />
                      {weekly.commentCount} {weekly.commentCount === 1 ? "response" : "responses"}
                    </span>
                    {weekly.author && (
                      <span className="font-body text-sm text-foreground-400">Started by {weekly.author}</span>
                    )}
                  </div>
                </div>
                {weekly.image && (
                  <img src={weekly.image} alt="" className="w-full md:w-80 h-56 md:h-full object-cover" />
                )}
              </div>
            </div>
          </section>
        )}

        {/* Join the Conversation */}
        <section
          id="conversations"
          className="relative px-5 md:px-10 lg:px-14 pb-16 md:pb-20 scroll-mt-24 overflow-hidden"
        >
          <PetalScatter count={4} />
          <div className="max-w-7xl mx-auto">
            <div className="mb-8 md:mb-10">
              <h2 className="font-display text-2xl md:text-3xl text-primary-800 mb-2">
                Join the Conversation
              </h2>
              <p className="font-body text-foreground-600 text-base md:text-lg max-w-2xl">
                Pick a topic, read what the community thinks, and add your own story.
              </p>
            </div>
            {discussions.status === "loading" && (
              <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
                <div className="hidden lg:block space-y-2">
                  {[0, 1, 2, 3].map((key) => (
                    <div key={key} className="h-24 rounded-2xl bg-background-200/60 animate-pulse" />
                  ))}
                </div>
                <div className="h-96 rounded-3xl bg-background-200/60 animate-pulse" />
              </div>
            )}
            {discussions.status === "error" && (
              <p role="alert" className="font-body text-red-700">
                Unable to load conversations: {discussions.error}
              </p>
            )}
            {discussions.status === "success" && (
              <ConversationBoard
                discussions={list}
                selectedId={selectedId}
                onSelect={(id) => selectTopic(id)}
              />
            )}
          </div>
        </section>

        {/* Food Poll */}
        <section id="poll" className="px-5 md:px-10 lg:px-14 pb-20 md:pb-28 scroll-mt-24">
          <div className="max-w-7xl mx-auto">
            <FoodPoll />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
