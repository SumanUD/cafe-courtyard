import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest, uploadImage } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { Article } from "@/types/article";
import { errorMessage, formatDate, slugify, useAdmin, useDirty } from "./helpers";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBlock,
  ImageUpload,
  LinkButton,
  LoadingBlock,
  PageHeader,
  SaveBar,
  SearchInput,
  Tabs,
  TextAreaField,
  TextField,
  Toggle,
} from "./ui";

type ArticleDraft = Omit<Article, "id">;

const defaultCategories = [
  "Food Stories",
  "Continental Culture",
  "Chef Diaries",
  "Travel & Taste",
  "Community Voices",
];

function emptyArticle(): ArticleDraft {
  return {
    slug: "",
    title: "",
    category: defaultCategories[0],
    excerpt: "",
    content: "",
    image: "",
    author: "",
    authorImage: "",
    readingTime: "",
    featured: false,
    createdAt: new Date().toISOString().slice(0, 10),
    isPublished: false,
    seoTitle: "",
    seoDescription: "",
    canonicalUrl: "",
    socialImage: "",
    noIndex: false,
  };
}

function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function ArticlesList() {
  const articles = useApi<Article[]>("/api/admin/articles");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"all" | "published" | "draft">("all");
  const all = articles.data || [];
  const filtered = all.filter(
    (article) =>
      (status === "all" || (status === "published") === article.isPublished) &&
      `${article.title} ${article.author} ${article.category}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      <PageHeader
        title="Flavor Files"
        description="Stories of continental food and culture published on the blog."
        actions={<LinkButton to="/admin/articles/new" icon="ri-add-line">New story</LinkButton>}
      />
      {articles.status === "error" && <ErrorBlock message={articles.error} onRetry={articles.reload} />}
      <Card bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-stone-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={status}
            onChange={setStatus}
            tabs={[
              { value: "all", label: "All", count: all.length },
              { value: "published", label: "Published", count: all.filter((a) => a.isPublished).length },
              { value: "draft", label: "Drafts", count: all.filter((a) => !a.isPublished).length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Search stories…" />
        </div>
        {articles.status === "loading" ? (
          <LoadingBlock />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="ri-article-line"
            title={all.length ? "No stories match your filters" : "No stories yet"}
            action={<LinkButton to="/admin/articles/new" icon="ri-add-line">Write a story</LinkButton>}
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {filtered.map((article) => (
              <li key={article.id}>
                <Link to={`/admin/articles/${article.id}`} className="flex items-center gap-4 px-4 py-3 hover:bg-stone-50">
                  {article.image ? (
                    <img src={article.image} alt="" className="h-14 w-20 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div className="flex h-14 w-20 shrink-0 items-center justify-center rounded-lg bg-stone-100 text-stone-400">
                      <i className="ri-image-line" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate text-sm font-medium text-stone-900">
                      {article.title}
                      {article.featured && <i className="ri-star-fill text-amber-500" title="Featured" />}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-stone-500">
                      {article.category} · {article.author} · {formatDate(article.createdAt)}
                    </p>
                  </div>
                  {article.isPublished ? <Badge tone="green">Published</Badge> : <Badge>Draft</Badge>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

/** Formatting toolbar for the plain-text article format rendered by ArticleContent. */
function ContentToolbar({
  textarea,
  value,
  onChange,
}: {
  textarea: React.RefObject<HTMLTextAreaElement | null>;
  value: string;
  onChange: (value: string) => void;
}) {
  const { notify } = useAdmin();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  /** Inserts a block at the cursor, separated from surrounding text by blank lines. */
  function insertBlock(block: string) {
    const element = textarea.current;
    const start = element?.selectionStart ?? value.length;
    const end = element?.selectionEnd ?? value.length;
    const before = value.slice(0, start).replace(/\s*$/, "");
    const after = value.slice(end).replace(/^\s*/, "");
    const next = `${before}${before ? "\n\n" : ""}${block}${after ? "\n\n" : ""}${after}`;
    onChange(next);
    requestAnimationFrame(() => {
      const position = before.length + (before ? 2 : 0) + block.length;
      element?.focus();
      element?.setSelectionRange(position, position);
    });
  }

  function selectedText(fallback: string) {
    const element = textarea.current;
    if (!element) return fallback;
    return value.slice(element.selectionStart, element.selectionEnd).trim() || fallback;
  }

  async function insertImage(file: File) {
    setUploading(true);
    try {
      const url = await uploadImage(file);
      const caption = window.prompt("Caption for this image (optional)", "") ?? "";
      insertBlock(`![${caption.replace(/[[\]]/g, "")}](${url})`);
    } catch (error) {
      notify(errorMessage(error), "error");
    } finally {
      setUploading(false);
    }
  }

  const tools = [
    { icon: "ri-heading", label: "Heading", run: () => insertBlock(`## ${selectedText("Section heading")}`) },
    { icon: "ri-h-3", label: "Subheading", run: () => insertBlock(`### ${selectedText("Subheading")}`) },
    { icon: "ri-double-quotes-l", label: "Pull quote", run: () => insertBlock(`> ${selectedText("A line worth remembering")}`) },
    {
      icon: "ri-list-unordered",
      label: "Bullet list",
      run: () =>
        insertBlock(
          selectedText("First item\nSecond item")
            .split("\n")
            .map((line) => `- ${line.replace(/^-\s*/, "")}`)
            .join("\n"),
        ),
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1 rounded-t-lg border border-b-0 border-stone-300 bg-stone-50 px-2 py-1.5">
      {tools.map((tool) => (
        <button
          key={tool.label}
          type="button"
          title={tool.label}
          aria-label={tool.label}
          onClick={tool.run}
          className="flex h-8 w-8 items-center justify-center rounded text-stone-600 hover:bg-white hover:text-stone-900"
        >
          <i className={`${tool.icon} text-base`} />
        </button>
      ))}
      <span className="mx-1 h-5 w-px bg-stone-300" />
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void insertImage(file);
          event.target.value = "";
        }}
      />
      <Button size="sm" variant="ghost" icon={uploading ? "ri-loader-4-line animate-spin" : "ri-image-add-line"} disabled={uploading} onClick={() => fileRef.current?.click()}>
        {uploading ? "Uploading…" : "Insert image"}
      </Button>
      <span className="ml-auto pr-1 text-xs text-stone-400">{wordCount(value)} words</span>
    </div>
  );
}

export function ArticleEditor() {
  const { id = "new" } = useParams();
  const isNew = id === "new";
  const navigate = useNavigate();
  const { notify, refreshStats } = useAdmin();
  const articles = useApi<Article[]>("/api/admin/articles");
  const [draft, setDraft] = useState<ArticleDraft>(emptyArticle);
  const [saved, setSaved] = useState<ArticleDraft>(emptyArticle);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const dirty = useDirty(draft, saved);

  const existing = articles.data?.find((article) => article.id === id);
  useEffect(() => {
    if (isNew) {
      const blank = emptyArticle();
      setDraft(blank);
      setSaved(blank);
      setSlugTouched(false);
    } else if (existing) {
      const { id: _id, ...values } = existing;
      setDraft(values);
      setSaved(values);
      setSlugTouched(true);
    }
  }, [isNew, existing]);

  const categories = useMemo(
    () => [...new Set([...defaultCategories, ...(articles.data || []).map((article) => article.category)])],
    [articles.data],
  );
  const suggestedReadingTime = `${Math.max(1, Math.round(wordCount(draft.content) / 200))} min read`;

  function update<K extends keyof ArticleDraft>(field: K, value: ArticleDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.image) {
      notify("Upload a cover image before saving.", "error");
      return;
    }
    setSaving(true);
    try {
      const payload = { ...draft, readingTime: draft.readingTime || suggestedReadingTime };
      const result = await apiRequest<Article>(isNew ? "/api/admin/articles" : `/api/admin/articles/${encodeURIComponent(id)}`, {
        method: isNew ? "POST" : "PUT",
        body: JSON.stringify(payload),
      });
      const { id: savedId, ...values } = result;
      setDraft(values);
      setSaved(values);
      refreshStats();
      notify(isNew ? "Story created." : "Story saved.");
      if (isNew) navigate(`/admin/articles/${savedId}`, { replace: true });
      else articles.reload();
    } catch (error) {
      notify(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete "${draft.title}"? This cannot be undone.`)) return;
    try {
      await apiRequest(`/api/admin/articles/${encodeURIComponent(id)}`, { method: "DELETE" });
      refreshStats();
      notify("Story deleted.");
      navigate("/admin/articles");
    } catch (error) {
      notify(errorMessage(error), "error");
    }
  }

  if (!isNew && articles.status === "loading") return <LoadingBlock />;
  if (!isNew && articles.status === "success" && !existing) {
    return <EmptyState icon="ri-article-line" title="Story not found" action={<LinkButton to="/admin/articles">Back to stories</LinkButton>} />;
  }

  return (
    <form onSubmit={save}>
      <PageHeader
        back={{ to: "/admin/articles", label: "Flavor Files" }}
        title={isNew ? "New story" : draft.title || "Edit story"}
        actions={
          !isNew && saved.isPublished ? (
            <a href={`/journal/${saved.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:text-primary-800">
              View on site <i className="ri-external-link-line" />
            </a>
          ) : undefined
        }
      />
      <datalist id="article-categories">
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card>
            <div className="space-y-4">
              <TextField
                label="Title"
                value={draft.title}
                required
                maxLength={200}
                onChange={(value) => {
                  update("title", value);
                  if (!slugTouched) update("slug", slugify(value));
                }}
              />
              <div className="grid gap-4 md:grid-cols-2">
                <TextField
                  label="URL slug"
                  value={draft.slug}
                  required
                  maxLength={160}
                  hint={`/journal/${draft.slug || "your-story"}`}
                  onChange={(value) => {
                    setSlugTouched(true);
                    update("slug", slugify(value));
                  }}
                />
                <TextField label="Category" value={draft.category} required maxLength={100} list="article-categories" onChange={(value) => update("category", value)} />
              </div>
              <TextAreaField label="Excerpt" value={draft.excerpt} required rows={3} maxLength={1000} showCount hint="Shown on cards and as the intro of the story." onChange={(value) => update("excerpt", value)} />
            </div>
          </Card>

          <Card title="Story" description="Separate paragraphs with a blank line. Use the toolbar for headings, quotes, lists and images.">
            <ContentToolbar textarea={contentRef} value={draft.content} onChange={(value) => update("content", value)} />
            <textarea
              ref={contentRef}
              aria-label="Story content"
              className="block min-h-[420px] w-full rounded-b-lg border border-stone-300 bg-white px-4 py-3 font-mono text-[13px] leading-6 text-stone-800 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15"
              value={draft.content}
              required
              maxLength={100000}
              onChange={(event) => update("content", event.target.value)}
            />
          </Card>

          <Card title="Search & sharing" description="Blank fields fall back to the title, excerpt and cover image.">
            <div className="space-y-4">
              <TextField label="SEO title" value={draft.seoTitle} maxLength={200} showCount onChange={(value) => update("seoTitle", value)} />
              <TextAreaField label="SEO description" value={draft.seoDescription} rows={2} maxLength={320} showCount onChange={(value) => update("seoDescription", value)} />
              <TextField label="Canonical URL" value={draft.canonicalUrl} maxLength={2048} placeholder="https://…" onChange={(value) => update("canonicalUrl", value)} />
              <div className="max-w-sm">
                <ImageUpload label="Social share image" value={draft.socialImage} aspect="aspect-[1200/630]" onChange={(value) => update("socialImage", value)} />
              </div>
              <Toggle label="Hide from search engines" description="Adds noindex and removes the story from the sitemap" checked={draft.noIndex} onChange={(value) => update("noIndex", value)} />
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Publishing">
            <div className="space-y-4">
              <Toggle label="Published" description="Visible on Flavor Files" checked={draft.isPublished} onChange={(value) => update("isPublished", value)} />
              <Toggle label="Featured" description="Shown as the lead story" checked={draft.featured} onChange={(value) => update("featured", value)} />
              <TextField label="Publication date" type="date" value={draft.createdAt} required onChange={(value) => update("createdAt", value)} />
              <TextField label="Reading time" value={draft.readingTime} maxLength={40} placeholder={suggestedReadingTime} hint="Leave blank to calculate automatically" onChange={(value) => update("readingTime", value)} />
            </div>
          </Card>

          <Card title="Cover image">
            <ImageUpload label="Cover" required value={draft.image} aspect="aspect-[16/10]" onChange={(value) => update("image", value)} />
          </Card>

          <Card title="Author">
            <div className="space-y-4">
              <TextField label="Name" value={draft.author} required maxLength={120} onChange={(value) => update("author", value)} />
              <div className="w-32">
                <ImageUpload label="Photo" compact value={draft.authorImage} aspect="aspect-square" onChange={(value) => update("authorImage", value)} />
              </div>
            </div>
          </Card>
        </div>
      </div>

      <SaveBar dirty={dirty} saving={saving} onDelete={isNew ? undefined : () => void remove()} submitLabel={isNew ? "Create story" : "Save changes"} />
    </form>
  );
}
