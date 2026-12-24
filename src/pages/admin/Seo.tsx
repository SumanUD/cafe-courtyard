import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { PageSeo } from "@/types/article";
import { errorMessage, useAdmin, useDirty } from "./helpers";
import {
  Button,
  Card,
  ErrorBlock,
  ImageUpload,
  LoadingBlock,
  PageHeader,
  TextAreaField,
  TextField,
  Toggle,
} from "./ui";

export default function SeoSection() {
  const { notify } = useAdmin();
  const pages = useApi<PageSeo[]>("/api/admin/seo");
  const [selectedPath, setSelectedPath] = useState("");
  const [draft, setDraft] = useState<PageSeo | null>(null);
  const [saving, setSaving] = useState(false);
  const saved = pages.data?.find((page) => page.path === selectedPath) || null;
  const dirty = useDirty(draft, saved);

  useEffect(() => {
    if (!selectedPath && pages.data?.length) setSelectedPath(pages.data[0].path);
  }, [pages.data, selectedPath]);

  useEffect(() => {
    setDraft(saved);
  }, [saved]);

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !pages.data) return;
    setSaving(true);
    try {
      const result = await apiRequest<PageSeo>("/api/admin/seo", { method: "PUT", body: JSON.stringify(draft) });
      pages.setData(pages.data.map((page) => (page.path === result.path ? result : page)));
      notify("SEO settings saved.");
    } catch (error) {
      notify(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  function update<K extends keyof PageSeo>(field: K, value: PageSeo[K]) {
    setDraft((current) => (current ? { ...current, [field]: value } : current));
  }

  return (
    <>
      <PageHeader
        title="SEO"
        description="Titles, descriptions and social previews for each page. Stories and dishes have their own SEO fields in their editors."
        actions={
          <>
            <a href="/sitemap.xml" target="_blank" rel="noreferrer" className="text-sm font-medium text-primary-700 hover:text-primary-800">sitemap.xml</a>
            <span className="text-stone-300">·</span>
            <a href="/robots.txt" target="_blank" rel="noreferrer" className="text-sm font-medium text-primary-700 hover:text-primary-800">robots.txt</a>
          </>
        }
      />
      {pages.status === "error" && <ErrorBlock message={pages.error} onRetry={pages.reload} />}
      {pages.status === "loading" ? (
        <LoadingBlock />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
          <Card bodyClassName="p-2" className="lg:self-start">
            <ul className="space-y-0.5">
              {(pages.data || []).map((page) => (
                <li key={page.path}>
                  <button
                    type="button"
                    onClick={() => setSelectedPath(page.path)}
                    className={`w-full rounded-lg px-3 py-2 text-left text-sm ${selectedPath === page.path ? "bg-primary-50 font-medium text-primary-900" : "text-stone-700 hover:bg-stone-50"}`}
                  >
                    <span className="block font-mono text-xs">{page.path}</span>
                    <span className="block truncate text-xs text-stone-500">{page.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          {draft && (
            <form onSubmit={save} className="space-y-6">
              <Card title={draft.path}>
                <div className="space-y-4">
                  <TextField label="Title" value={draft.title} required maxLength={200} showCount onChange={(value) => update("title", value)} />
                  <TextAreaField label="Meta description" value={draft.description} required rows={3} maxLength={320} showCount onChange={(value) => update("description", value)} />
                  <TextField label="Canonical URL" value={draft.canonicalUrl} maxLength={2048} hint="Leave blank to use the page URL" onChange={(value) => update("canonicalUrl", value)} />
                  <div className="max-w-sm">
                    <ImageUpload label="Social share image" value={draft.socialImage} aspect="aspect-[1200/630]" onChange={(value) => update("socialImage", value)} />
                  </div>
                  <Toggle label="Hide from search engines" description="Adds noindex and removes the page from the sitemap" checked={draft.noIndex} onChange={(value) => update("noIndex", value)} />
                </div>
              </Card>

              <Card title="Search preview">
                <div className="max-w-xl">
                  <p className="truncate text-xs text-stone-500">{window.location.host}{draft.path}</p>
                  <p className="truncate text-lg text-[#1a0dab]">{draft.title || "Page title"}</p>
                  <p className="line-clamp-2 text-sm text-stone-600">{draft.description || "Meta description"}</p>
                </div>
              </Card>

              <div className="flex items-center justify-end gap-3">
                {dirty && <span className="text-sm text-amber-700">Unsaved changes</span>}
                <Button type="submit" icon="ri-save-3-line" disabled={saving || !dirty}>
                  {saving ? "Saving…" : "Save SEO settings"}
                </Button>
              </div>
            </form>
          )}
        </div>
      )}
    </>
  );
}
