import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { AdminComment, AdminDiscussion, CommentStatus } from "@/types/content";
import { errorMessage, formatDate, useAdmin } from "./helpers";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  SearchInput,
  Tabs,
} from "./ui";

const statusBadge: Record<CommentStatus, { tone: "amber" | "green" | "red"; label: string }> = {
  pending: { tone: "amber", label: "Pending" },
  approved: { tone: "green", label: "Approved" },
  rejected: { tone: "red", label: "Rejected" },
};

export default function CommentsSection() {
  const { notify, refreshStats } = useAdmin();
  const [searchParams, setSearchParams] = useSearchParams();
  const discussionId = searchParams.get("discussion") || "";
  const [status, setStatus] = useState<CommentStatus | "all">("pending");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const discussions = useApi<AdminDiscussion[]>("/api/admin/discussions");
  const comments = useApi<AdminComment[]>(
    `/api/admin/comments${discussionId ? `?discussionId=${encodeURIComponent(discussionId)}` : ""}`,
  );

  const all = comments.data || [];
  const count = (value: CommentStatus) => all.filter((comment) => comment.status === value).length;
  const visible = all.filter(
    (comment) =>
      (status === "all" || comment.status === status) &&
      `${comment.name} ${comment.email} ${comment.comment}`.toLowerCase().includes(query.toLowerCase()),
  );
  const allVisibleSelected = visible.length > 0 && visible.every((comment) => selected.has(comment.id));

  async function setCommentStatus(ids: string[], next: CommentStatus) {
    setBusy(true);
    try {
      await apiRequest("/api/admin/comments", { method: "PATCH", body: JSON.stringify({ ids, status: next }) });
      comments.setData(all.map((comment) => (ids.includes(comment.id) ? { ...comment, status: next } : comment)));
      setSelected(new Set());
      refreshStats();
      const noun = ids.length === 1 ? "Comment" : `${ids.length} comments`;
      notify(next === "approved" ? `${noun} approved — now visible on the site.` : next === "rejected" ? `${noun} rejected.` : `${noun} moved back to pending.`);
    } catch (error) {
      notify(errorMessage(error), "error");
    } finally {
      setBusy(false);
    }
  }

  async function remove(comment: AdminComment) {
    if (!window.confirm(`Permanently delete the comment from ${comment.name}?`)) return;
    try {
      await apiRequest(`/api/admin/comments/${comment.id}`, { method: "DELETE" });
      comments.setData(all.filter((item) => item.id !== comment.id));
      refreshStats();
      notify("Comment deleted.");
    } catch (error) {
      notify(errorMessage(error), "error");
    }
  }

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <>
      <PageHeader title="Comments" description="Nothing guests write appears on the website until you approve it." />
      {comments.status === "error" && <ErrorBlock message={comments.error} onRetry={comments.reload} />}
      <Card bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-stone-100 p-4 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            value={status}
            onChange={(value) => {
              setStatus(value);
              setSelected(new Set());
            }}
            tabs={[
              { value: "pending", label: "Pending", count: count("pending") },
              { value: "approved", label: "Approved", count: count("approved") },
              { value: "rejected", label: "Rejected", count: count("rejected") },
              { value: "all", label: "All", count: all.length },
            ]}
          />
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={discussionId}
              onChange={(event) => {
                setSelected(new Set());
                setSearchParams(event.target.value ? { discussion: event.target.value } : {});
              }}
              className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-700 sm:max-w-xs"
            >
              <option value="">All conversations</option>
              {(discussions.data || []).map((discussion) => (
                <option key={discussion.id} value={discussion.id}>
                  {discussion.title}
                </option>
              ))}
            </select>
            <SearchInput value={query} onChange={setQuery} placeholder="Search comments…" />
          </div>
        </div>

        {visible.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 border-b border-stone-100 bg-stone-50 px-4 py-2">
            <label className="flex items-center gap-2 text-sm text-stone-600">
              <input
                type="checkbox"
                className="h-4 w-4 accent-primary-700"
                checked={allVisibleSelected}
                onChange={() => setSelected(allVisibleSelected ? new Set() : new Set(visible.map((comment) => comment.id)))}
              />
              {selected.size ? `${selected.size} selected` : "Select all"}
            </label>
            {selected.size > 0 && (
              <div className="flex gap-2">
                <Button size="sm" icon="ri-check-double-line" disabled={busy} onClick={() => void setCommentStatus([...selected], "approved")}>
                  Approve
                </Button>
                <Button size="sm" variant="secondary" icon="ri-close-line" disabled={busy} onClick={() => void setCommentStatus([...selected], "rejected")}>
                  Reject
                </Button>
              </div>
            )}
          </div>
        )}

        {comments.status === "loading" ? (
          <LoadingBlock />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={status === "pending" ? "ri-checkbox-circle-line" : "ri-chat-off-line"}
            title={status === "pending" ? "No comments waiting for review" : "No comments here"}
            description={status === "pending" ? "New comments from The Circle will show up here." : undefined}
          />
        ) : (
          <ul className="divide-y divide-stone-100">
            {visible.map((comment) => (
              <li key={comment.id} className={`flex gap-3 px-4 py-4 ${selected.has(comment.id) ? "bg-primary-50/40" : ""}`}>
                <input type="checkbox" aria-label={`Select comment from ${comment.name}`} className="mt-1 h-4 w-4 shrink-0 accent-primary-700" checked={selected.has(comment.id)} onChange={() => toggle(comment.id)} />
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-100 text-sm font-semibold text-primary-800">
                  {comment.name.trim().charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
                    <span className="font-medium text-stone-900">{comment.name}</span>
                    <a href={`mailto:${comment.email}`} className="text-stone-500 hover:text-primary-700">
                      {comment.email}
                    </a>
                    <Badge tone={statusBadge[comment.status].tone}>{statusBadge[comment.status].label}</Badge>
                  </div>
                  <p className="mt-0.5 text-xs text-stone-400">
                    on <span className="text-stone-600">{comment.discussionTitle}</span> · {formatDate(comment.createdAt, true)}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-stone-700">{comment.comment}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {comment.status !== "approved" && (
                      <Button size="sm" icon="ri-check-line" disabled={busy} onClick={() => void setCommentStatus([comment.id], "approved")}>
                        Approve
                      </Button>
                    )}
                    {comment.status !== "rejected" && (
                      <Button size="sm" variant="secondary" icon="ri-close-line" disabled={busy} onClick={() => void setCommentStatus([comment.id], "rejected")}>
                        {comment.status === "approved" ? "Unpublish" : "Reject"}
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" icon="ri-delete-bin-line" onClick={() => void remove(comment)}>
                      Delete
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
