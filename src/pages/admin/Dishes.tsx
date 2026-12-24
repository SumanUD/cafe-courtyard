import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { Article } from "@/types/article";
import type { Dish } from "@/types/content";
import { errorMessage, slugify, useAdmin, useDirty } from "./helpers";
import {
  Badge,
  Card,
  EmptyState,
  ErrorBlock,
  ImageUpload,
  LinkButton,
  ListEditor,
  LoadingBlock,
  MultiImageUpload,
  NumberField,
  PageHeader,
  SaveBar,
  SearchInput,
  SelectField,
  TagPicker,
  TextAreaField,
  TextField,
  Toggle,
} from "./ui";

type DishDraft = Omit<Dish, "id" | "createdAt">;

const defaultCategories = [
  "Chef's Signature",
  "Community Favourites",
  "Seasonal Specials",
  "Coffee Collection",
  "Sweet Endings",
];

const dietaryOptions = [
  "Vegetarian",
  "Vegan",
  "Gluten-free",
  "Dairy-free",
  "Egg-free",
  "Contains nuts",
  "Seafood",
  "Contains pork",
];

const emptyDish: DishDraft = {
  slug: "",
  name: "",
  category: defaultCategories[0],
  tagline: "",
  image: "",
  gallery: [],
  story: "",
  origin: "",
  ingredients: [],
  method: [],
  chefNotes: "",
  chefName: "",
  pairings: [],
  dietary: [],
  prepTime: "",
  cookTime: "",
  serves: "",
  difficulty: "",
  spiceLevel: 0,
  price: "",
  relatedStorySlug: "",
  featured: false,
  isPublished: false,
  sortOrder: 0,
  seoTitle: "",
  seoDescription: "",
};

function toDraft(dish: Dish): DishDraft {
  const { id: _id, createdAt: _createdAt, ...draft } = dish;
  return draft;
}

export function DishesList() {
  const dishes = useApi<Dish[]>("/api/admin/dishes");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const categories = useMemo(
    () => [...new Set([...defaultCategories, ...(dishes.data || []).map((dish) => dish.category)])],
    [dishes.data],
  );
  const filtered = (dishes.data || []).filter(
    (dish) =>
      (category === "all" || dish.category === category) &&
      `${dish.name} ${dish.tagline} ${dish.origin}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <>
      <PageHeader
        title="Plate Stories"
        description="The dishes on The Table — their stories, ingredients and chef's notes."
        actions={<LinkButton to="/admin/dishes/new" icon="ri-add-line">New dish</LinkButton>}
      />
      {dishes.status === "error" && <ErrorBlock message={dishes.error} onRetry={dishes.reload} />}
      <Card bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-stone-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput value={query} onChange={setQuery} placeholder="Search dishes…" />
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700"
          >
            <option value="all">All categories</option>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        {dishes.status === "loading" ? (
          <LoadingBlock />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="ri-restaurant-2-line"
            title={dishes.data?.length ? "No dishes match your filters" : "No dishes yet"}
            description="Add your first Plate Story to show it on The Table."
            action={<LinkButton to="/admin/dishes/new" icon="ri-add-line">New dish</LinkButton>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Dish</th>
                  <th className="hidden px-4 py-3 font-medium md:table-cell">Category</th>
                  <th className="hidden px-4 py-3 font-medium lg:table-cell">Details</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="hidden px-4 py-3 text-right font-medium sm:table-cell">Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((dish) => (
                  <tr key={dish.id} className="hover:bg-stone-50">
                    <td className="px-4 py-3">
                      <Link to={`/admin/dishes/${dish.id}`} className="flex items-center gap-3">
                        <img src={dish.image} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 font-medium text-stone-900">
                            {dish.name}
                            {dish.featured && <i className="ri-star-fill text-amber-500" title="Featured" />}
                          </span>
                          <span className="block truncate text-xs text-stone-500">{dish.tagline || dish.origin}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="hidden px-4 py-3 text-stone-600 md:table-cell">{dish.category}</td>
                    <td className="hidden px-4 py-3 text-xs text-stone-500 lg:table-cell">
                      {dish.ingredients.length} ingredients
                      {dish.method.length > 0 && ` · ${dish.method.length} steps`}
                      {dish.price && ` · ${dish.price}`}
                    </td>
                    <td className="px-4 py-3">
                      {dish.isPublished ? <Badge tone="green">Published</Badge> : <Badge>Draft</Badge>}
                    </td>
                    <td className="hidden px-4 py-3 text-right text-stone-500 sm:table-cell">{dish.sortOrder}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}

export function DishEditor() {
  const { id = "new" } = useParams();
  const isNew = id === "new";
  const navigate = useNavigate();
  const { notify, refreshStats } = useAdmin();
  const dishes = useApi<Dish[]>("/api/admin/dishes");
  const articles = useApi<Article[]>("/api/admin/articles");
  const [draft, setDraft] = useState<DishDraft>(emptyDish);
  const [saved, setSaved] = useState<DishDraft>(emptyDish);
  const [slugTouched, setSlugTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const dirty = useDirty(draft, saved);

  const existing = dishes.data?.find((dish) => dish.id === id);
  useEffect(() => {
    if (isNew) {
      setDraft(emptyDish);
      setSaved(emptyDish);
      setSlugTouched(false);
    } else if (existing) {
      setDraft(toDraft(existing));
      setSaved(toDraft(existing));
      setSlugTouched(true);
    }
  }, [isNew, existing]);

  const categories = useMemo(
    () => [...new Set([...defaultCategories, ...(dishes.data || []).map((dish) => dish.category)])],
    [dishes.data],
  );

  function update<K extends keyof DishDraft>(field: K, value: DishDraft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.image) {
      notify("Upload a hero image before saving.", "error");
      return;
    }
    setSaving(true);
    try {
      const result = await apiRequest<Dish>(isNew ? "/api/admin/dishes" : `/api/admin/dishes/${encodeURIComponent(id)}`, {
        method: isNew ? "POST" : "PUT",
        body: JSON.stringify(draft),
      });
      setSaved(toDraft(result));
      setDraft(toDraft(result));
      refreshStats();
      notify(isNew ? "Dish created." : "Dish saved.");
      if (isNew) navigate(`/admin/dishes/${result.id}`, { replace: true });
      else dishes.reload();
    } catch (error) {
      notify(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm(`Delete "${draft.name}"? This cannot be undone.`)) return;
    try {
      await apiRequest(`/api/admin/dishes/${encodeURIComponent(id)}`, { method: "DELETE" });
      refreshStats();
      notify("Dish deleted.");
      navigate("/admin/dishes");
    } catch (error) {
      notify(errorMessage(error), "error");
    }
  }

  if (!isNew && dishes.status === "loading") return <LoadingBlock />;
  if (!isNew && dishes.status === "success" && !existing) {
    return <EmptyState icon="ri-restaurant-2-line" title="Dish not found" action={<LinkButton to="/admin/dishes">Back to dishes</LinkButton>} />;
  }

  return (
    <form onSubmit={save}>
      <PageHeader
        back={{ to: "/admin/dishes", label: "Plate Stories" }}
        title={isNew ? "New dish" : draft.name || "Edit dish"}
        actions={
          !isNew && saved.isPublished ? (
            <a href={`/dish/${saved.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-700 hover:text-primary-800">
              View on site <i className="ri-external-link-line" />
            </a>
          ) : undefined
        }
      />
      <datalist id="dish-categories">
        {categories.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card title="Basics">
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                label="Dish name"
                value={draft.name}
                required
                maxLength={160}
                onChange={(value) => {
                  update("name", value);
                  if (!slugTouched) update("slug", slugify(value));
                }}
              />
              <TextField
                label="URL slug"
                value={draft.slug}
                required
                maxLength={160}
                hint={`/dish/${draft.slug || "your-dish"}`}
                onChange={(value) => {
                  setSlugTouched(true);
                  update("slug", slugify(value));
                }}
              />
              <TextField label="Category" value={draft.category} required maxLength={100} list="dish-categories" hint="Pick one or type a new category" onChange={(value) => update("category", value)} />
              <TextField label="Origin" value={draft.origin} maxLength={120} placeholder="e.g. Veneto, Italy" onChange={(value) => update("origin", value)} />
            </div>
            <div className="mt-4">
              <TextField label="Tagline" value={draft.tagline} maxLength={240} placeholder="A one-line hook shown under the name" showCount onChange={(value) => update("tagline", value)} />
            </div>
          </Card>

          <Card title="The story" description="Where it comes from, why it's on our menu, the memory it carries. Separate paragraphs with a blank line.">
            <TextAreaField label="Story" value={draft.story} rows={9} maxLength={20000} showCount onChange={(value) => update("story", value)} />
          </Card>

          <Card title="Recipe">
            <div className="space-y-6">
              <ListEditor label="Ingredients" items={draft.ingredients} onChange={(value) => update("ingredients", value)} placeholder="e.g. 200g Arborio rice — press Enter to add" />
              <ListEditor label="Method (optional)" items={draft.method} onChange={(value) => update("method", value)} placeholder="Describe a step…" numbered multiline hint="Shown as numbered steps on the dish page. Leave empty to keep the method secret." />
            </div>
          </Card>

          <Card title="Chef's notes & pairings">
            <div className="space-y-4">
              <TextAreaField label="Chef's notes" value={draft.chefNotes} rows={4} maxLength={4000} onChange={(value) => update("chefNotes", value)} />
              <TextField label="Note attributed to" value={draft.chefName} maxLength={120} placeholder="e.g. Chef Arjun Mehta" onChange={(value) => update("chefName", value)} />
              <ListEditor label="Pairs well with" items={draft.pairings} onChange={(value) => update("pairings", value)} placeholder="e.g. Pinot Grigio" />
            </div>
          </Card>

          <Card title="Search & sharing" description="Leave blank to use the dish name and tagline.">
            <div className="space-y-4">
              <TextField label="SEO title" value={draft.seoTitle} maxLength={200} showCount onChange={(value) => update("seoTitle", value)} />
              <TextAreaField label="SEO description" value={draft.seoDescription} rows={2} maxLength={320} showCount onChange={(value) => update("seoDescription", value)} />
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Visibility">
            <div className="space-y-4">
              <Toggle label="Published" description="Visible on Plate Stories" checked={draft.isPublished} onChange={(value) => update("isPublished", value)} />
              <Toggle label="Featured" description="Spotlighted on the home page and at the top of the list" checked={draft.featured} onChange={(value) => update("featured", value)} />
              <NumberField label="Sort order" value={draft.sortOrder} hint="Lower numbers appear first" onChange={(value) => update("sortOrder", value)} />
            </div>
          </Card>

          <Card title="Images">
            <div className="space-y-5">
              <ImageUpload label="Hero image" required value={draft.image} aspect="aspect-[4/5]" onChange={(value) => update("image", value)} />
              <MultiImageUpload label="Gallery" value={draft.gallery} onChange={(value) => update("gallery", value)} />
            </div>
          </Card>

          <Card title="At a glance">
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Prep time" value={draft.prepTime} maxLength={40} placeholder="15 min" onChange={(value) => update("prepTime", value)} />
              <TextField label="Cook time" value={draft.cookTime} maxLength={40} placeholder="40 min" onChange={(value) => update("cookTime", value)} />
              <TextField label="Serves" value={draft.serves} maxLength={40} placeholder="2" onChange={(value) => update("serves", value)} />
              <TextField label="Price" value={draft.price} maxLength={40} placeholder="₹650" onChange={(value) => update("price", value)} />
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <SelectField
                label="Difficulty"
                value={draft.difficulty}
                onChange={(value) => update("difficulty", value as DishDraft["difficulty"])}
                options={[
                  { value: "", label: "Not set" },
                  { value: "Easy", label: "Easy" },
                  { value: "Medium", label: "Medium" },
                  { value: "Challenging", label: "Challenging" },
                ]}
              />
              <div>
                <p className="mb-1.5 text-sm font-medium text-stone-700">Spice level</p>
                <div className="flex rounded-lg border border-stone-300 p-0.5">
                  {[0, 1, 2, 3].map((level) => (
                    <button
                      key={level}
                      type="button"
                      aria-pressed={draft.spiceLevel === level}
                      onClick={() => update("spiceLevel", level)}
                      className={`flex-1 rounded-md py-1.5 text-xs ${draft.spiceLevel === level ? "bg-red-50 text-red-700" : "text-stone-500"}`}
                    >
                      {level === 0 ? "None" : "🌶".repeat(level)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-4">
              <TagPicker label="Dietary" options={dietaryOptions} value={draft.dietary} onChange={(value) => update("dietary", value)} />
            </div>
          </Card>

          <Card title="Related Flavor Files story">
            <SelectField
              label="Story"
              value={draft.relatedStorySlug}
              onChange={(value) => update("relatedStorySlug", value)}
              options={[
                { value: "", label: "None" },
                ...(articles.data || []).map((article) => ({ value: article.slug, label: article.title })),
                ...(draft.relatedStorySlug && !articles.data?.some((article) => article.slug === draft.relatedStorySlug)
                  ? [{ value: draft.relatedStorySlug, label: `${draft.relatedStorySlug} (missing)` }]
                  : []),
              ]}
            />
          </Card>
        </div>
      </div>

      <SaveBar dirty={dirty} saving={saving} onDelete={isNew ? undefined : () => void remove()} submitLabel={isNew ? "Create dish" : "Save changes"} />
    </form>
  );
}
