import { useRef, useState } from "react";
import { apiRequest, uploadImage } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { GalleryCategory, GalleryData, GalleryItem } from "@/types/content";
import { errorMessage, inputClass, useAdmin } from "./helpers";
import {
  Badge,
  Button,
  Card,
  Drawer,
  EmptyState,
  ErrorBlock,
  ImageUpload,
  LoadingBlock,
  NumberField,
  PageHeader,
  SelectField,
  TextAreaField,
  TextField,
  Toggle,
} from "./ui";

type ItemDraft = Omit<GalleryItem, "id" | "category" | "createdAt">;

function titleFromFile(name: string) {
  const base = name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  return base.charAt(0).toUpperCase() + base.slice(1);
}

function CategoryManager({
  categories,
  counts,
  onChanged,
}: {
  categories: GalleryCategory[];
  counts: Map<string | null, number>;
  onChanged: () => void;
}) {
  const { notify } = useAdmin();
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await action();
      notify(message);
      onChanged();
      return true;
    } catch (error) {
      notify(errorMessage(error), "error");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function saveCategory(category: GalleryCategory, changes: Partial<GalleryCategory>) {
    const next = { ...category, ...changes };
    return apiRequest(`/api/admin/gallery/categories/${category.id}`, {
      method: "PUT",
      body: JSON.stringify({ name: next.name, sortOrder: next.sortOrder }),
    });
  }

  function move(index: number, offset: number) {
    const ordered = [...categories];
    const [item] = ordered.splice(index, 1);
    ordered.splice(index + offset, 0, item);
    void run(
      () => Promise.all(ordered.map((category, position) => (category.sortOrder === position ? null : saveCategory(category, { sortOrder: position })))),
      "Category order updated.",
    );
  }

  return (
    <Card title="Categories" description="Shown as filters on The Frame." bodyClassName="p-3">
      <ul className="space-y-0.5">
        {categories.map((category, index) => (
          <li key={category.id} className="group flex items-center gap-1 rounded-lg px-2 py-1.5 hover:bg-stone-50">
            {editing?.id === category.id ? (
              <form
                className="flex flex-1 gap-1"
                onSubmit={(event) => {
                  event.preventDefault();
                  const name = editing.name.trim();
                  if (!name) return;
                  void run(() => saveCategory(category, { name }), "Category renamed.").then((ok) => ok && setEditing(null));
                }}
              >
                <input autoFocus className={`${inputClass} py-1`} value={editing.name} maxLength={60} onChange={(event) => setEditing({ id: category.id, name: event.target.value })} />
                <Button type="submit" size="sm" disabled={busy}>Save</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
              </form>
            ) : (
              <>
                <span className="flex-1 truncate text-sm text-stone-800">{category.name}</span>
                <span className="mr-1 text-xs text-stone-400">{counts.get(category.id) || 0}</span>
                <div className="flex opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                  <button type="button" aria-label="Move up" disabled={index === 0 || busy} onClick={() => move(index, -1)} className="h-7 w-7 rounded text-stone-500 hover:bg-stone-200 disabled:opacity-30">
                    <i className="ri-arrow-up-s-line" />
                  </button>
                  <button type="button" aria-label="Move down" disabled={index === categories.length - 1 || busy} onClick={() => move(index, 1)} className="h-7 w-7 rounded text-stone-500 hover:bg-stone-200 disabled:opacity-30">
                    <i className="ri-arrow-down-s-line" />
                  </button>
                  <button type="button" aria-label="Rename" onClick={() => setEditing({ id: category.id, name: category.name })} className="h-7 w-7 rounded text-stone-500 hover:bg-stone-200">
                    <i className="ri-pencil-line" />
                  </button>
                  <button
                    type="button"
                    aria-label="Delete"
                    disabled={busy}
                    onClick={() => {
                      if (window.confirm(`Delete the "${category.name}" category? Its photos will become uncategorised.`)) {
                        void run(() => apiRequest(`/api/admin/gallery/categories/${category.id}`, { method: "DELETE" }), "Category deleted.");
                      }
                    }}
                    className="h-7 w-7 rounded text-stone-500 hover:bg-red-50 hover:text-red-600"
                  >
                    <i className="ri-delete-bin-line" />
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
      <form
        className="mt-2 flex gap-2 border-t border-stone-100 px-1 pt-3"
        onSubmit={(event) => {
          event.preventDefault();
          const name = newName.trim();
          if (!name) return;
          void run(
            () => apiRequest("/api/admin/gallery/categories", { method: "POST", body: JSON.stringify({ name, sortOrder: categories.length }) }),
            "Category added.",
          ).then((ok) => ok && setNewName(""));
        }}
      >
        <input className={inputClass} placeholder="New category" value={newName} maxLength={60} onChange={(event) => setNewName(event.target.value)} />
        <Button type="submit" variant="secondary" icon="ri-add-line" disabled={busy || !newName.trim()}>
          Add
        </Button>
      </form>
    </Card>
  );
}

export default function GallerySection() {
  const { notify, refreshStats } = useAdmin();
  const gallery = useApi<GalleryData>("/api/admin/gallery");
  const [filter, setFilter] = useState<string>("all");
  const [editing, setEditing] = useState<{ id: string; draft: ItemDraft } | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ done: number; total: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const categories = gallery.data?.categories || [];
  const items = gallery.data?.items || [];
  const counts = new Map<string | null, number>();
  items.forEach((item) => counts.set(item.categoryId, (counts.get(item.categoryId) || 0) + 1));
  const visible = items.filter((item) =>
    filter === "all" ? true : filter === "none" ? !item.categoryId : item.categoryId === filter,
  );
  const uploadCategory = filter !== "all" && filter !== "none" ? filter : null;

  async function uploadFiles(files: FileList | null) {
    if (!files?.length) return;
    const list = Array.from(files);
    setUploadProgress({ done: 0, total: list.length });
    let failures = 0;
    for (const [index, file] of list.entries()) {
      try {
        const image = await uploadImage(file);
        await apiRequest("/api/admin/gallery/items", {
          method: "POST",
          body: JSON.stringify({
            title: titleFromFile(file.name),
            description: "",
            image,
            categoryId: uploadCategory,
            featured: false,
            isPublished: true,
            sortOrder: items.length + index,
          }),
        });
      } catch (error) {
        failures += 1;
        notify(`${file.name}: ${errorMessage(error)}`, "error");
      }
      setUploadProgress({ done: index + 1, total: list.length });
    }
    setUploadProgress(null);
    if (failures < list.length) notify(`${list.length - failures} photo${list.length - failures === 1 ? "" : "s"} added.`);
    gallery.reload();
    refreshStats();
  }

  function openItem(item: GalleryItem) {
    const { id, category: _category, createdAt: _createdAt, ...draft } = item;
    setEditing({ id, draft });
  }

  async function saveItem() {
    if (!editing) return;
    setSaving(true);
    try {
      await apiRequest(`/api/admin/gallery/items/${editing.id}`, { method: "PUT", body: JSON.stringify(editing.draft) });
      notify("Photo updated.");
      setEditing(null);
      gallery.reload();
    } catch (error) {
      notify(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  async function deleteItem() {
    if (!editing || !window.confirm("Delete this photo from The Frame?")) return;
    try {
      await apiRequest(`/api/admin/gallery/items/${editing.id}`, { method: "DELETE" });
      notify("Photo deleted.");
      setEditing(null);
      gallery.reload();
      refreshStats();
    } catch (error) {
      notify(errorMessage(error), "error");
    }
  }

  function updateDraft<K extends keyof ItemDraft>(field: K, value: ItemDraft[K]) {
    setEditing((current) => (current ? { ...current, draft: { ...current.draft, [field]: value } } : current));
  }

  const filterChips = [
    { value: "all", label: "All", count: items.length },
    ...categories.map((category) => ({ value: category.id, label: category.name, count: counts.get(category.id) || 0 })),
    ...(counts.get(null) ? [{ value: "none", label: "Uncategorised", count: counts.get(null) || 0 }] : []),
  ];

  return (
    <>
      <PageHeader
        title="The Frame"
        description="Photos for the gallery. Upload several at once — they're added to the selected category."
        actions={
          <Button icon="ri-upload-cloud-2-line" onClick={() => fileRef.current?.click()} disabled={Boolean(uploadProgress)}>
            Upload photos
          </Button>
        }
      />
      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
        className="hidden"
        onChange={(event) => {
          void uploadFiles(event.target.files);
          event.target.value = "";
        }}
      />
      {gallery.status === "error" && <ErrorBlock message={gallery.error} onRetry={gallery.reload} />}
      {gallery.status === "loading" ? (
        <LoadingBlock />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
          <div className="lg:sticky lg:top-20 lg:self-start">
            <CategoryManager categories={categories} counts={counts} onChanged={gallery.reload} />
          </div>
          <div className="min-w-0 space-y-4">
            <div className="flex gap-2 overflow-x-auto pb-1">
              {filterChips.map((chip) => (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => setFilter(chip.value)}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm transition-colors ${
                    filter === chip.value ? "border-primary-700 bg-primary-700 text-white" : "border-stone-300 bg-white text-stone-600 hover:border-stone-400"
                  }`}
                >
                  {chip.label}
                  <span className={`text-xs ${filter === chip.value ? "text-white/70" : "text-stone-400"}`}>{chip.count}</span>
                </button>
              ))}
            </div>

            <div
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void uploadFiles(event.dataTransfer.files);
              }}
              className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition-colors ${
                dragging ? "border-primary-500 bg-primary-50" : "border-stone-300 bg-white"
              }`}
            >
              {uploadProgress ? (
                <div className="w-full max-w-xs">
                  <p className="mb-2 text-sm text-stone-600">
                    Uploading {uploadProgress.done} of {uploadProgress.total}…
                  </p>
                  <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                    <div className="h-full bg-primary-600 transition-all" style={{ width: `${(uploadProgress.done / uploadProgress.total) * 100}%` }} />
                  </div>
                </div>
              ) : (
                <>
                  <i className="ri-image-add-line mb-1 text-2xl text-stone-400" />
                  <p className="text-sm text-stone-600">
                    Drop photos here or{" "}
                    <button type="button" className="font-medium text-primary-700 hover:underline" onClick={() => fileRef.current?.click()}>
                      browse
                    </button>
                  </p>
                  <p className="mt-0.5 text-xs text-stone-500">
                    They'll be added to{" "}
                    <span className="font-medium">{categories.find((category) => category.id === uploadCategory)?.name || "no category"}</span>
                  </p>
                </>
              )}
            </div>

            {visible.length === 0 ? (
              <Card>
                <EmptyState icon="ri-gallery-line" title="No photos here yet" description="Upload photos to start filling The Frame." />
              </Card>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                {visible.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openItem(item)}
                    className="group overflow-hidden rounded-xl border border-stone-200 bg-white text-left shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="relative aspect-square overflow-hidden bg-stone-100">
                      <img src={item.image} alt={item.title} loading="lazy" className={`h-full w-full object-cover transition-transform group-hover:scale-105 ${item.isPublished ? "" : "opacity-50"}`} />
                      <div className="absolute left-2 top-2 flex gap-1">
                        {item.featured && <Badge tone="amber" icon="ri-star-fill">Home</Badge>}
                        {!item.isPublished && <Badge icon="ri-eye-off-line">Hidden</Badge>}
                      </div>
                    </div>
                    <div className="p-3">
                      <p className="truncate text-sm font-medium text-stone-900">{item.title || "Untitled"}</p>
                      <p className="truncate text-xs text-stone-500">{item.category || "Uncategorised"}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <Drawer
        open={Boolean(editing)}
        title="Edit photo"
        onClose={() => setEditing(null)}
        footer={
          <>
            <Button variant="danger" icon="ri-delete-bin-line" onClick={() => void deleteItem()}>
              Delete
            </Button>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button icon="ri-save-3-line" disabled={saving} onClick={() => void saveItem()}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </>
        }
      >
        {editing && (
          <>
            <ImageUpload label="Image" required value={editing.draft.image} onChange={(value) => value && updateDraft("image", value)} />
            <TextField label="Title" value={editing.draft.title} maxLength={160} onChange={(value) => updateDraft("title", value)} />
            <TextAreaField label="Caption" value={editing.draft.description} rows={3} maxLength={600} showCount onChange={(value) => updateDraft("description", value)} />
            <SelectField
              label="Category"
              value={editing.draft.categoryId || ""}
              onChange={(value) => updateDraft("categoryId", value || null)}
              options={[{ value: "", label: "Uncategorised" }, ...categories.map((category) => ({ value: category.id, label: category.name }))]}
            />
            <NumberField label="Sort order" value={editing.draft.sortOrder} hint="Lower numbers appear first" onChange={(value) => updateDraft("sortOrder", value)} />
            <div className="space-y-4 rounded-lg bg-stone-50 p-4">
              <Toggle label="Visible on the website" checked={editing.draft.isPublished} onChange={(value) => updateDraft("isPublished", value)} />
              <Toggle label="Show on the home page" description="Featured photos appear in The Frame section on the home page" checked={editing.draft.featured} onChange={(value) => updateDraft("featured", value)} />
            </div>
          </>
        )}
      </Drawer>
    </>
  );
}
