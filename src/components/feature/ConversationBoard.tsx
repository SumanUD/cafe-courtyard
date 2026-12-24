import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { Discussion, PublicComment } from "@/types/content";

const fieldClass =
  "w-full rounded-xl border border-background-300 bg-background-50 px-4 py-3 font-body text-base text-foreground-900 placeholder:text-foreground-400 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-200 transition";

const maxComment = 2000;

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

function relativeDate(value: string) {
  const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["year", 31536000],
    ["month", 2592000],
    ["week", 604800],
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
  for (const [unit, size] of units) {
    if (seconds >= size) return format.format(-Math.floor(seconds / size), unit);
  }
  return "just now";
}

function CommentForm({ discussion }: { discussion: Discussion }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setStatus("sending");
    try {
      await apiRequest(`/api/discussions/${discussion.id}/comments`, {
        method: "POST",
        body: JSON.stringify({ name, email, comment, website }),
      });
      setStatus("sent");
      setComment("");
    } catch (submitError) {
      setStatus("idle");
      setError(submitError instanceof Error ? submitError.message : "Your comment could not be sent.");
    }
  }

  if (!discussion.isOpen) {
    return (
      <div className="rounded-2xl bg-background-200/50 border border-background-300/50 p-5 flex items-center gap-3">
        <i className="ri-lock-line text-foreground-500 text-lg" />
        <p className="font-body text-foreground-600">This conversation is closed for new comments.</p>
      </div>
    );
  }

  if (status === "sent") {
    return (
      <div role="status" className="rounded-2xl bg-primary-50 border border-primary-200 p-6 text-center">
        <div className="w-12 h-12 rounded-full bg-primary-600 text-background-50 flex items-center justify-center mx-auto mb-3">
          <i className="ri-check-line text-2xl" />
        </div>
        <p className="font-display text-lg text-primary-800 mb-1">Comment received</p>
        <p className="font-body text-foreground-600 leading-relaxed">
          Thanks! Your comment is awaiting approval and will appear once our team reviews it.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="mt-4 font-body text-sm text-primary-700 underline"
        >
          Write another comment
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-background-50 border border-background-200 p-5 md:p-6 space-y-4">
      <div>
        <h4 className="font-display text-lg text-primary-800 font-normal">Add your voice</h4>
        <p className="font-body text-sm text-foreground-500">
          Comments are reviewed before they appear. Your email is never shown publicly.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="font-body text-sm text-foreground-700 mb-1.5 block">Name</span>
          <input
            className={fieldClass}
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={80}
            autoComplete="name"
            placeholder="Your name"
          />
        </label>
        <label className="block">
          <span className="font-body text-sm text-foreground-700 mb-1.5 block">Email</span>
          <input
            className={fieldClass}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            maxLength={254}
            autoComplete="email"
            placeholder="you@example.com"
          />
        </label>
      </div>
      <label className="block">
        <span className="font-body text-sm text-foreground-700 mb-1.5 flex justify-between">
          <span>Comment</span>
          <span className={comment.length > maxComment * 0.9 ? "text-accent-600" : "text-foreground-400"}>
            {comment.length} / {maxComment}
          </span>
        </span>
        <textarea
          className={`${fieldClass} min-h-[130px] resize-y`}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          required
          maxLength={maxComment}
          placeholder="Share your story, memory, or opinion…"
        />
      </label>
      <label className="sr-only" aria-hidden="true">
        Website
        <input
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </label>
      {error && (
        <p role="alert" className="font-body text-sm text-red-700 bg-red-50 rounded-lg px-3 py-2">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={status === "sending"}
        className="inline-flex items-center gap-2 bg-primary-600 text-background-50 font-body text-sm font-medium px-6 py-3 rounded-full hover:bg-primary-500 transition-colors disabled:opacity-60"
      >
        {status === "sending" ? "Sending…" : "Post comment"}
        <i className="ri-send-plane-2-line" />
      </button>
    </form>
  );
}

function DiscussionPanel({ discussion }: { discussion: Discussion }) {
  const comments = useApi<PublicComment[]>(`/api/discussions/${discussion.id}/comments`);

  return (
    <div className="bg-background-100 rounded-3xl border border-background-200/50 overflow-hidden">
      {discussion.image && (
        <img src={discussion.image} alt="" className="w-full h-48 md:h-60 object-cover" />
      )}
      <div className="p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {discussion.category && (
            <span className="text-accent-600 text-xs font-body uppercase tracking-wider bg-accent-100/40 px-2.5 py-1 rounded-full">
              {discussion.category}
            </span>
          )}
          {!discussion.isOpen && (
            <span className="text-foreground-500 text-xs font-body uppercase tracking-wider bg-background-200 px-2.5 py-1 rounded-full">
              Closed
            </span>
          )}
        </div>
        <h3 className="font-display text-2xl md:text-3xl text-primary-800 leading-tight mb-3">
          {discussion.title}
        </h3>
        {discussion.prompt && (
          <p className="font-body text-foreground-600 text-base md:text-lg leading-relaxed whitespace-pre-line">
            {discussion.prompt}
          </p>
        )}
        {discussion.author && (
          <p className="font-body text-sm text-foreground-400 mt-3">Started by {discussion.author}</p>
        )}

        <div className="mt-8">
          <h4 className="font-body text-xs uppercase tracking-widest text-foreground-500 font-semibold mb-4">
            {comments.status === "success"
              ? `${comments.data.length} ${comments.data.length === 1 ? "response" : "responses"}`
              : "Responses"}
          </h4>

          {comments.status === "loading" && (
            <div className="space-y-3">
              {[0, 1].map((key) => (
                <div key={key} className="h-20 rounded-2xl bg-background-200/60 animate-pulse" />
              ))}
            </div>
          )}
          {comments.status === "error" && (
            <p role="alert" className="font-body text-sm text-red-700">
              Unable to load comments: {comments.error}
            </p>
          )}
          {comments.status === "success" && comments.data.length === 0 && (
            <div className="rounded-2xl border border-dashed border-background-300 p-6 text-center">
              <i className="ri-chat-smile-2-line text-3xl text-foreground-300 block mb-2" />
              <p className="font-body text-foreground-500">Be the first to share your thoughts.</p>
            </div>
          )}
          {comments.status === "success" && comments.data.length > 0 && (
            <ul className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
              {comments.data.map((comment) => (
                <li key={comment.id} className="flex gap-3 bg-background-50 rounded-2xl p-4 border border-background-200/50">
                  <span className="w-10 h-10 shrink-0 rounded-full bg-primary-100 text-primary-700 font-body font-semibold flex items-center justify-center">
                    {initials(comment.name) || "?"}
                  </span>
                  <div className="min-w-0">
                    <p className="font-body text-sm">
                      <span className="font-semibold text-foreground-800">{comment.name}</span>
                      <span className="text-foreground-400"> · </span>
                      <time dateTime={comment.createdAt} className="text-foreground-400">
                        {relativeDate(comment.createdAt)}
                      </time>
                    </p>
                    <p className="font-body text-foreground-700 text-base leading-relaxed whitespace-pre-wrap break-words mt-1">
                      {comment.comment}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-8">
          <CommentForm discussion={discussion} />
        </div>
      </div>
    </div>
  );
}

export default function ConversationBoard({
  discussions,
  selectedId,
  onSelect,
}: {
  discussions: Discussion[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const selected = discussions.find((discussion) => discussion.id === selectedId) || discussions[0];
  if (!selected) {
    return (
      <p className="font-body text-foreground-500 text-center py-12">
        No conversations are open right now. Check back soon.
      </p>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr] lg:gap-8 items-start">
      {/* Mobile picker */}
      <div className="lg:hidden flex gap-2 overflow-x-auto pb-2 -mx-5 px-5">
        {discussions.map((discussion) => (
          <button
            key={discussion.id}
            type="button"
            onClick={() => onSelect(discussion.id)}
            aria-pressed={discussion.id === selected.id}
            className={`shrink-0 max-w-[240px] text-left font-body text-sm px-4 py-2.5 rounded-2xl border transition-colors ${
              discussion.id === selected.id
                ? "bg-primary-800 text-background-50 border-primary-800"
                : "bg-background-100 text-foreground-700 border-background-200"
            }`}
          >
            <span className="line-clamp-2">{discussion.title}</span>
          </button>
        ))}
      </div>

      {/* Desktop list */}
      <nav aria-label="Conversations" className="hidden lg:block lg:sticky lg:top-28">
        <ul className="space-y-2">
          {discussions.map((discussion) => {
            const active = discussion.id === selected.id;
            return (
              <li key={discussion.id}>
                <button
                  type="button"
                  onClick={() => onSelect(discussion.id)}
                  aria-current={active ? "true" : undefined}
                  className={`w-full text-left rounded-2xl p-4 border transition-all duration-300 ${
                    active
                      ? "bg-primary-600 border-primary-600 shadow-lg shadow-primary-900/10"
                      : "bg-background-100 border-background-200/50 hover:border-primary-200"
                  }`}
                >
                  {discussion.category && (
                    <span
                      className={`text-xs font-body uppercase tracking-wider ${
                        active ? "text-secondary-300" : "text-accent-600"
                      }`}
                    >
                      {discussion.category}
                    </span>
                  )}
                  <span
                    className={`block font-display text-base leading-snug mt-1 ${
                      active ? "text-background-50" : "text-primary-800"
                    }`}
                  >
                    {discussion.title}
                  </span>
                  <span
                    className={`mt-2 flex items-center gap-1 font-body text-xs ${
                      active ? "text-background-300" : "text-foreground-400"
                    }`}
                  >
                    <i className="ri-chat-1-line" />
                    {discussion.commentCount} {discussion.commentCount === 1 ? "response" : "responses"}
                    {!discussion.isOpen && <span className="ml-2">· Closed</span>}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <DiscussionPanel key={selected.id} discussion={selected} />
    </div>
  );
}
