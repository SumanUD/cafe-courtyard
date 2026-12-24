import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { AdminDiscussion } from "@/types/content";
import { errorMessage, formatDate, useAdmin } from "./helpers";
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
  TextAreaField,
  TextField,
  Toggle,
} from "./ui";

type DiscussionDraft = Pick<
  AdminDiscussion,
  "title" | "prompt" | "category" | "image" | "author" | "isFeatured" | "isOpen" | "isPublished" | "sortOrder"
>;

const emptyDiscussion: DiscussionDraft = {
  title: "",
  prompt: "",
  category: "Food Questions",
  image: "",
  author: "",
  isFeatured: false,
  isOpen: true,
  isPublished: true,
  sortOrder: 0,
};

const categorySuggestions = [
  "Discussion of the Week",
  "Food Questions",
  "Community Opinions",
  "Featured Conversations",
  "Food Memories",
];

export default function DiscussionsSection() {
  const { notify, refreshStats } = useAdmin();
  const discussions = useApi<AdminDiscussion[]>("/api/admin/discussions");
  const [editing, setEditing] = useState<{ id: string | null; draft: DiscussionDraft } | null>(null);
  const [saving, setSaving] = useState(false);

  function update<K extends keyof DiscussionDraft>(field: K, value: DiscussionDraft[K]) {
    setEditing((current) => (current ? { ...current, draft: { ...current.draft, [field]: value } } : current));
  }

  function open(discussion: AdminDiscussion) {
    const { title, prompt, category, image, author, isFeatured, isOpen, isPublished, sortOrder } = discussion;
    setEditing({ id: discussion.id, draft: { title, prompt, category, image, author, isFeatured, isOpen, isPublished, sortOrder } });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await apiRequest(editing.id ? `/api/admin/discussions/${editing.id}` : "/api/admin/discussions", {
        method: editing.id ? "PUT" : "POST",
        body: JSON.stringify(editing.draft),
      });
      notify(editing.id ? "Conversation updated." : "Conversation added to The Circle.");
      setEditing(null);
      discussions.reload();
      refreshStats();
    } catch (error) {
      notify(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!editing?.id) return;
    if (!window.confirm("Delete this conversation and all of its comments?")) return;
    try {
      await apiRequest(`/api/admin/discussions/${editing.id}`, { method: "DELETE" });
      notify("Conversation deleted.");
      setEditing(null);
      discussions.reload();
      refreshStats();
    } catch (error) {
      notify(errorMessage(error), "error");
    }
  }

  return (
    <>
      <PageHeader
        title="Conversations"
        description="Questions and topics in “Join the Conversation”. Guests comment on these; you approve each comment before it appears."
        actions={
          <Button icon="ri-add-line" onClick={() => setEditing({ id: null, draft: emptyDiscussion })}>
            New topic
          </Button>
        }
      />
      {discussions.status === "error" && <ErrorBlock message={discussions.error} onRetry={discussions.reload} />}
      {discussions.status === "loading" ? (
        <LoadingBlock />
      ) : discussions.data?.length === 0 ? (
        <Card>
          <EmptyState
            icon="ri-discuss-line"
            title="No conversations yet"
            description="Ask your guests a question to get The Circle talking."
            action={<Button icon="ri-add-line" onClick={() => setEditing({ id: null, draft: emptyDiscussion })}>New topic</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {(discussions.data || []).map((discussion) => (
            <Card key={discussion.id} className={discussion.isFeatured ? "ring-1 ring-amber-300" : ""}>
              <div className="flex items-start gap-4">
                {discussion.image && <img src={discussion.image} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />}
                <div className="min-w-0 flex-1">
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    {discussion.isFeatured && <Badge tone="amber" icon="ri-star-fill">Discussion of the Week</Badge>}
                    {discussion.category && !discussion.isFeatured && <Badge>{discussion.category}</Badge>}
                    {!discussion.isPublished && <Badge icon="ri-eye-off-line">Hidden</Badge>}
                    {!discussion.isOpen && <Badge tone="red" icon="ri-lock-line">Closed</Badge>}
                  </div>
                  <h3 className="text-sm text-stone-900">{discussion.title}</h3>
                  {discussion.prompt && <p className="mt-1 line-clamp-2 text-sm text-stone-500">{discussion.prompt}</p>}
                  <p className="mt-2 text-xs text-stone-400">
                    {discussion.author ? `${discussion.author} · ` : ""}
                    {formatDate(discussion.createdAt)}
                  </p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3">
                <div className="flex gap-4 text-xs">
                  <span className="flex items-center gap-1 text-stone-600">
                    <i className="ri-chat-1-line" /> {discussion.commentCount} published
                  </span>
                  <Link to={`/admin/comments?discussion=${discussion.id}`} className={`flex items-center gap-1 ${discussion.pendingCount ? "font-medium text-amber-700" : "text-stone-400"}`}>
                    <i className="ri-time-line" /> {discussion.pendingCount} pending
                  </Link>
                </div>
                <div className="flex gap-2">
                  <Link to={`/admin/comments?discussion=${discussion.id}`} className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-100">
                    Comments
                  </Link>
                  <Button size="sm" variant="secondary" icon="ri-pencil-line" onClick={() => open(discussion)}>
                    Edit
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <datalist id="discussion-categories">
        {categorySuggestions.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>

      <Drawer
        open={Boolean(editing)}
        title={editing?.id ? "Edit conversation" : "New conversation"}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <form onSubmit={save} className="space-y-4">
            <TextField label="Question or topic" value={editing.draft.title} required maxLength={200} placeholder="e.g. What's your first memory of European coffee?" onChange={(value) => update("title", value)} />
            <TextAreaField label="Prompt" value={editing.draft.prompt} rows={4} maxLength={4000} hint="A short invitation that helps guests respond." onChange={(value) => update("prompt", value)} />
            <div className="grid grid-cols-2 gap-3">
              <TextField label="Category" value={editing.draft.category} maxLength={80} list="discussion-categories" onChange={(value) => update("category", value)} />
              <TextField label="Started by" value={editing.draft.author} maxLength={120} placeholder="e.g. Chef Arjun" onChange={(value) => update("author", value)} />
            </div>
            <ImageUpload label="Image (optional)" value={editing.draft.image} aspect="aspect-[16/9]" onChange={(value) => update("image", value)} />
            <NumberField label="Sort order" value={editing.draft.sortOrder} hint="Lower numbers appear first" onChange={(value) => update("sortOrder", value)} />
            <div className="space-y-4 rounded-lg bg-stone-50 p-4">
              <Toggle label="Published" description="Show this topic in The Circle" checked={editing.draft.isPublished} onChange={(value) => update("isPublished", value)} />
              <Toggle label="Open for comments" description="Turn off to keep the thread but stop new comments" checked={editing.draft.isOpen} onChange={(value) => update("isOpen", value)} />
              <Toggle label="Discussion of the Week" description="Highlight this topic at the top of The Circle" checked={editing.draft.isFeatured} onChange={(value) => update("isFeatured", value)} />
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-stone-200 pt-4">
              {editing.id ? (
                <Button variant="danger" icon="ri-delete-bin-line" onClick={() => void remove()}>
                  Delete
                </Button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" icon="ri-save-3-line" disabled={saving}>
                  {saving ? "Saving…" : editing.id ? "Save" : "Create topic"}
                </Button>
              </div>
            </div>
          </form>
        )}
      </Drawer>
    </>
  );
}
