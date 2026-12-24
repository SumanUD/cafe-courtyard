import type { Article } from "@/types/article";

export function formatStoryDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/** Uses the stored reading time, or estimates one at 200 words per minute. */
export function readingTimeFor(article: Pick<Article, "readingTime" | "content">) {
  if (article.readingTime) return article.readingTime;
  const words = article.content.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} min read`;
}
