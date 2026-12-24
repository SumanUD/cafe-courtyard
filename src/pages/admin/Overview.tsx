import { useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { AdminComment, Poll } from "@/types/content";
import { errorMessage, formatDate, useAdmin } from "./helpers";
import { Badge, Button, Card, EmptyState, LinkButton, PageHeader } from "./ui";

function StatCard({
  label,
  value,
  detail,
  icon,
  to,
  highlight = false,
}: {
  label: string;
  value: number | string;
  detail?: string;
  icon: string;
  to: string;
  highlight?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`group rounded-xl border bg-white p-5 shadow-sm transition-shadow hover:shadow-md ${
        highlight ? "border-amber-300 ring-1 ring-amber-200" : "border-stone-200"
      }`}
    >
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-stone-500">{label}</p>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-lg text-lg ${
            highlight ? "bg-amber-100 text-amber-700" : "bg-primary-50 text-primary-700"
          }`}
        >
          <i className={icon} />
        </span>
      </div>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">{value}</p>
      {detail && <p className="mt-1 text-xs text-stone-500">{detail}</p>}
    </Link>
  );
}

export default function Overview() {
  const { stats, refreshStats, notify } = useAdmin();
  const pending = useApi<AdminComment[]>("/api/admin/comments?status=pending");
  const polls = useApi<Poll[]>("/api/admin/polls");
  const [busy, setBusy] = useState<string | null>(null);
  const activePoll = polls.data?.find((poll) => poll.isActive);

  async function moderate(comment: AdminComment, status: "approved" | "rejected") {
    setBusy(comment.id);
    try {
      await apiRequest("/api/admin/comments", {
        method: "PATCH",
        body: JSON.stringify({ ids: [comment.id], status }),
      });
      pending.setData((pending.data || []).filter((item) => item.id !== comment.id));
      refreshStats();
      notify(status === "approved" ? "Comment approved and published." : "Comment rejected.");
    } catch (error) {
      notify(errorMessage(error), "error");
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Welcome back"
        description="Here's what's happening across the Courtyard today."
        actions={
          <>
            <LinkButton to="/admin/articles/new" variant="secondary" icon="ri-quill-pen-line">
              New story
            </LinkButton>
            <LinkButton to="/admin/dishes/new" icon="ri-add-line">
              New dish
            </LinkButton>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Comments to review"
          value={stats?.pendingComments ?? "–"}
          detail={`${stats?.approvedComments ?? 0} published in total`}
          icon="ri-chat-check-line"
          to="/admin/comments"
          highlight={Boolean(stats?.pendingComments)}
        />
        <StatCard
          label="Unread messages"
          value={stats?.unreadMessages ?? "–"}
          detail="From the contact form"
          icon="ri-mail-unread-line"
          to="/admin/messages"
          highlight={Boolean(stats?.unreadMessages)}
        />
        <StatCard
          label="Poll votes"
          value={stats?.activePollVotes ?? "–"}
          detail="On the active poll"
          icon="ri-bar-chart-horizontal-line"
          to="/admin/polls"
        />
        <StatCard
          label="Live conversations"
          value={stats?.liveDiscussions ?? "–"}
          detail="Topics in The Circle"
          icon="ri-discuss-line"
          to="/admin/discussions"
        />
        <StatCard
          label="Plate Stories"
          value={stats?.publishedDishes ?? "–"}
          detail={`${stats?.totalDishes ?? 0} dishes in total`}
          icon="ri-restaurant-2-line"
          to="/admin/dishes"
        />
        <StatCard
          label="Flavor Files"
          value={stats?.publishedArticles ?? "–"}
          detail={`${stats?.draftArticles ?? 0} drafts`}
          icon="ri-article-line"
          to="/admin/articles"
        />
        <StatCard
          label="Gallery photos"
          value={stats?.galleryImages ?? "–"}
          detail="Across The Frame"
          icon="ri-gallery-line"
          to="/admin/gallery"
        />
        <StatCard
          label="Gallery categories"
          value={stats?.galleryCategories ?? "–"}
          detail="Filters on the gallery page"
          icon="ri-price-tag-3-line"
          to="/admin/gallery"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card
          title="Awaiting moderation"
          description="New comments stay hidden until you approve them."
          actions={
            <Link to="/admin/comments" className="text-sm font-medium text-primary-700 hover:text-primary-800">
              View all
            </Link>
          }
          bodyClassName=""
        >
          {pending.status === "success" && pending.data.length === 0 ? (
            <EmptyState icon="ri-checkbox-circle-line" title="You're all caught up" description="No comments are waiting for review." />
          ) : (
            <ul className="divide-y divide-stone-100">
              {(pending.data || []).slice(0, 5).map((comment) => (
                <li key={comment.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      <span className="font-medium text-stone-900">{comment.name}</span>
                      <span className="text-stone-400"> on </span>
                      <span className="text-stone-700">{comment.discussionTitle}</span>
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm text-stone-600">{comment.comment}</p>
                    <p className="mt-1 text-xs text-stone-400">{formatDate(comment.createdAt, true)}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Button size="sm" icon="ri-check-line" disabled={busy === comment.id} onClick={() => void moderate(comment, "approved")}>
                      Approve
                    </Button>
                    <Button size="sm" variant="secondary" icon="ri-close-line" disabled={busy === comment.id} onClick={() => void moderate(comment, "rejected")}>
                      Reject
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          title="Food Poll of the Month"
          actions={
            <Link to="/admin/polls" className="text-sm font-medium text-primary-700 hover:text-primary-800">
              Manage
            </Link>
          }
        >
          {activePoll ? (
            <div>
              <div className="mb-4 flex items-start justify-between gap-2">
                <p className="text-sm font-medium text-stone-900">{activePoll.question}</p>
                <Badge tone={activePoll.isClosed ? "stone" : "green"}>{activePoll.isClosed ? "Closed" : "Live"}</Badge>
              </div>
              <ul className="space-y-3">
                {activePoll.options.map((option) => {
                  const percent = activePoll.totalVotes ? Math.round((option.votes / activePoll.totalVotes) * 100) : 0;
                  return (
                    <li key={option.id}>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="font-medium text-stone-700">{option.label}</span>
                        <span className="text-stone-500">
                          {option.votes} · {percent}%
                        </span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-stone-100">
                        <div className="h-full rounded-full bg-primary-600" style={{ width: `${percent}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 text-xs text-stone-500">
                {activePoll.totalVotes} votes
                {activePoll.endsAt ? ` · closes ${formatDate(activePoll.endsAt)}` : ""}
              </p>
            </div>
          ) : (
            <EmptyState
              icon="ri-bar-chart-horizontal-line"
              title="No active poll"
              description="Start a poll to let guests vote for the next dish."
              action={<LinkButton to="/admin/polls" icon="ri-add-line">Create poll</LinkButton>}
            />
          )}
        </Card>
      </div>
    </>
  );
}
