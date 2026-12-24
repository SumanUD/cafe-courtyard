import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { Poll, PollVote } from "@/types/content";
import { errorMessage, formatDate, inputClass, useAdmin } from "./helpers";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBlock,
  ImageUpload,
  LoadingBlock,
  PageHeader,
  SearchInput,
  Tabs,
  TextAreaField,
  TextField,
  Toggle,
} from "./ui";

interface OptionDraft {
  id: string | null;
  label: string;
  description: string;
  image: string;
  votes: number;
}

interface PollDraft {
  question: string;
  description: string;
  endsAt: string;
  isActive: boolean;
  options: OptionDraft[];
}

function blankOption(): OptionDraft {
  return { id: null, label: "", description: "", image: "", votes: 0 };
}

const emptyPoll: PollDraft = {
  question: "",
  description: "",
  endsAt: "",
  isActive: true,
  options: [blankOption(), blankOption(), blankOption()],
};

function toDraft(poll: Poll): PollDraft {
  return {
    question: poll.question,
    description: poll.description,
    endsAt: poll.endsAt || "",
    isActive: poll.isActive,
    options: poll.options.map((option) => ({ ...option })),
  };
}

/** Neutralises spreadsheet formula prefixes so exported data can't execute in Excel/Sheets. */
function csvCell(value: string) {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

function downloadCsv(poll: Poll, votes: PollVote[]) {
  const rows = [
    ["Name", "Email", "Phone", "Voted for", "Date"],
    ...votes.map((vote) => [vote.name, vote.email, vote.phone, vote.option, new Date(vote.createdAt).toISOString()]),
  ];
  const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `poll-${poll.id}-votes.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function PollStatus({ poll }: { poll: Poll }) {
  if (!poll.isActive) return <Badge>Inactive</Badge>;
  if (poll.isClosed) return <Badge tone="red" icon="ri-lock-line">Closed</Badge>;
  return <Badge tone="green" icon="ri-record-circle-fill">Live</Badge>;
}

function Results({ poll }: { poll: Poll }) {
  const votes = useApi<PollVote[]>(`/api/admin/polls/${poll.id}/votes`);
  const [query, setQuery] = useState("");
  const leader = Math.max(...poll.options.map((option) => option.votes), 0);
  const filtered = (votes.data || []).filter((vote) =>
    `${vote.name} ${vote.email} ${vote.phone} ${vote.option}`.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      <Card title="Results" description={`${poll.totalVotes} vote${poll.totalVotes === 1 ? "" : "s"} so far`}>
        <ul className="space-y-4">
          {poll.options.map((option) => {
            const percent = poll.totalVotes ? Math.round((option.votes / poll.totalVotes) * 100) : 0;
            const leading = option.votes > 0 && option.votes === leader;
            return (
              <li key={option.id} className="flex items-center gap-3">
                {option.image && <img src={option.image} alt="" className="h-10 w-10 shrink-0 rounded-lg object-cover" />}
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                    <span className="flex items-center gap-1.5 font-medium text-stone-800">
                      {option.label}
                      {leading && <i className="ri-trophy-line text-amber-500" title="Leading" />}
                    </span>
                    <span className="shrink-0 text-stone-500">
                      <span className="font-semibold text-stone-900">{percent}%</span> · {option.votes}
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-stone-100">
                    <div className={`h-full rounded-full transition-all ${leading ? "bg-primary-600" : "bg-primary-300"}`} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card
        title="Voters"
        description="Names and contact details submitted with each vote."
        bodyClassName=""
        actions={
          <Button size="sm" variant="secondary" icon="ri-download-2-line" disabled={!votes.data?.length} onClick={() => votes.data && downloadCsv(poll, votes.data)}>
            Export CSV
          </Button>
        }
      >
        <div className="border-b border-stone-100 p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Search voters…" />
        </div>
        {votes.status === "loading" ? (
          <LoadingBlock />
        ) : votes.status === "error" ? (
          <div className="p-4">
            <ErrorBlock message={votes.error} onRetry={votes.reload} />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon="ri-user-voice-line" title="No votes yet" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Contact</th>
                  <th className="px-4 py-2.5 font-medium">Voted for</th>
                  <th className="hidden px-4 py-2.5 font-medium md:table-cell">When</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filtered.map((vote) => (
                  <tr key={vote.id}>
                    <td className="px-4 py-2.5 font-medium text-stone-900">{vote.name}</td>
                    <td className="px-4 py-2.5 text-stone-600">
                      <a href={`mailto:${vote.email}`} className="block hover:text-primary-700">{vote.email}</a>
                      {vote.phone && <span className="text-xs text-stone-400">{vote.phone}</span>}
                    </td>
                    <td className="px-4 py-2.5 text-stone-700">{vote.option}</td>
                    <td className="hidden px-4 py-2.5 text-stone-500 md:table-cell">{formatDate(vote.createdAt, true)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function PollEditor({
  poll,
  onSaved,
  onDeleted,
  onCancel,
}: {
  poll: Poll | null;
  onSaved: (poll: Poll) => void;
  onDeleted: () => void;
  onCancel: () => void;
}) {
  const { notify, refreshStats } = useAdmin();
  const [draft, setDraft] = useState<PollDraft>(poll ? toDraft(poll) : emptyPoll);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDraft(poll ? toDraft(poll) : emptyPoll);
  }, [poll]);

  function updateOption(index: number, changes: Partial<OptionDraft>) {
    setDraft((current) => ({
      ...current,
      options: current.options.map((option, i) => (i === index ? { ...option, ...changes } : option)),
    }));
  }

  function removeOption(index: number) {
    const option = draft.options[index];
    if (option.votes > 0 && !window.confirm(`"${option.label}" has ${option.votes} vote(s). Removing it also deletes those votes when you save. Continue?`)) return;
    setDraft((current) => ({ ...current, options: current.options.filter((_, i) => i !== index) }));
  }

  function moveOption(index: number, offset: number) {
    setDraft((current) => {
      const options = [...current.options];
      const [item] = options.splice(index, 1);
      options.splice(index + offset, 0, item);
      return { ...current, options };
    });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const options = draft.options.filter((option) => option.label.trim());
    if (options.length < 2) {
      notify("Add at least two options.", "error");
      return;
    }
    setSaving(true);
    try {
      const saved = await apiRequest<Poll>(poll ? `/api/admin/polls/${poll.id}` : "/api/admin/polls", {
        method: poll ? "PUT" : "POST",
        body: JSON.stringify({
          ...draft,
          endsAt: draft.endsAt || null,
          options: options.map(({ id, label, description, image }) => ({ id, label, description, image })),
        }),
      });
      refreshStats();
      notify(poll ? "Poll saved." : "Poll created.");
      onSaved(saved);
    } catch (error) {
      notify(errorMessage(error), "error");
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!poll || !window.confirm("Delete this poll and all of its votes?")) return;
    try {
      await apiRequest(`/api/admin/polls/${poll.id}`, { method: "DELETE" });
      refreshStats();
      notify("Poll deleted.");
      onDeleted();
    } catch (error) {
      notify(errorMessage(error), "error");
    }
  }

  return (
    <form onSubmit={save} className="space-y-6">
      <Card title="Question">
        <div className="space-y-4">
          <TextField label="Poll question" value={draft.question} required maxLength={240} placeholder="Which continental dish should we feature next?" onChange={(value) => setDraft({ ...draft, question: value })} />
          <TextAreaField label="Description" value={draft.description} rows={2} maxLength={600} placeholder="Your vote shapes the next story on Plate Stories." onChange={(value) => setDraft({ ...draft, description: value })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField label="Voting closes on" type="date" value={draft.endsAt} hint="Optional. Voting stays open through this date." onChange={(value) => setDraft({ ...draft, endsAt: value })} />
            <div className="rounded-lg bg-stone-50 p-4">
              <Toggle label="Poll of the Month" description="Show on the website. Only one poll can be active; activating this one deactivates the others." checked={draft.isActive} onChange={(value) => setDraft({ ...draft, isActive: value })} />
            </div>
          </div>
        </div>
      </Card>

      <Card
        title="Options"
        description="Between 2 and 8 choices. An image makes each option a visual tile."
        actions={
          <Button size="sm" variant="secondary" icon="ri-add-line" disabled={draft.options.length >= 8} onClick={() => setDraft({ ...draft, options: [...draft.options, blankOption()] })}>
            Add option
          </Button>
        }
      >
        <ol className="space-y-3">
          {draft.options.map((option, index) => (
            <li key={option.id || `new-${index}`} className="flex gap-3 rounded-lg border border-stone-200 p-3">
              <div className="w-20 shrink-0">
                <ImageUpload label="" compact value={option.image} aspect="aspect-square" onChange={(value) => updateOption(index, { image: value })} />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <input className={inputClass} placeholder={`Option ${index + 1}`} value={option.label} maxLength={120} onChange={(event) => updateOption(index, { label: event.target.value })} />
                <input className={inputClass} placeholder="Short description (optional)" value={option.description} maxLength={300} onChange={(event) => updateOption(index, { description: event.target.value })} />
                {option.votes > 0 && <p className="text-xs text-stone-500">{option.votes} vote(s)</p>}
              </div>
              <div className="flex shrink-0 flex-col">
                <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => moveOption(index, -1)} className="h-7 w-7 rounded text-stone-500 hover:bg-stone-100 disabled:opacity-30">
                  <i className="ri-arrow-up-s-line" />
                </button>
                <button type="button" aria-label="Move down" disabled={index === draft.options.length - 1} onClick={() => moveOption(index, 1)} className="h-7 w-7 rounded text-stone-500 hover:bg-stone-100 disabled:opacity-30">
                  <i className="ri-arrow-down-s-line" />
                </button>
                <button type="button" aria-label="Remove option" disabled={draft.options.length <= 2} onClick={() => removeOption(index)} className="h-7 w-7 rounded text-stone-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-30">
                  <i className="ri-delete-bin-line" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        {poll ? (
          <Button variant="danger" icon="ri-delete-bin-line" onClick={() => void remove()}>
            Delete poll
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" icon="ri-save-3-line" disabled={saving}>
            {saving ? "Saving…" : poll ? "Save poll" : "Create poll"}
          </Button>
        </div>
      </div>
    </form>
  );
}

export default function PollsSection() {
  const polls = useApi<Poll[]>("/api/admin/polls");
  const [searchParams, setSearchParams] = useSearchParams();
  const [view, setView] = useState<"results" | "edit">("results");
  const selectedId = searchParams.get("poll");
  const list = polls.data || [];
  const selected = selectedId === "new" ? null : list.find((poll) => poll.id === selectedId) || list[0] || null;
  const creating = selectedId === "new";

  function select(id: string, nextView: "results" | "edit" = "results") {
    setSearchParams({ poll: id });
    setView(nextView);
  }

  return (
    <>
      <PageHeader
        title="Food Polls"
        description="Run the Food Poll of the Month. Guests leave their name, email and (optionally) phone with each vote."
        actions={
          <Button icon="ri-add-line" onClick={() => select("new", "edit")}>
            New poll
          </Button>
        }
      />
      {polls.status === "error" && <ErrorBlock message={polls.error} onRetry={polls.reload} />}
      {polls.status === "loading" ? (
        <LoadingBlock />
      ) : list.length === 0 && !creating ? (
        <Card>
          <EmptyState
            icon="ri-bar-chart-horizontal-line"
            title="No polls yet"
            description="Pick a few dishes and let your guests choose."
            action={<Button icon="ri-add-line" onClick={() => select("new", "edit")}>Create the first poll</Button>}
          />
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
          <Card title="All polls" bodyClassName="p-2" className="lg:sticky lg:top-20 lg:self-start">
            <ul className="space-y-1">
              {creating && (
                <li className="rounded-lg bg-primary-50 px-3 py-2.5 text-sm font-medium text-primary-800">
                  <i className="ri-add-line mr-1" /> New poll
                </li>
              )}
              {list.map((poll) => (
                <li key={poll.id}>
                  <button
                    type="button"
                    onClick={() => select(poll.id)}
                    className={`w-full rounded-lg px-3 py-2.5 text-left transition-colors ${
                      !creating && selected?.id === poll.id ? "bg-primary-50" : "hover:bg-stone-50"
                    }`}
                  >
                    <span className="line-clamp-2 text-sm font-medium text-stone-900">{poll.question}</span>
                    <span className="mt-1.5 flex items-center gap-2 text-xs text-stone-500">
                      <PollStatus poll={poll} />
                      {poll.totalVotes} votes
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <div className="min-w-0">
            {creating ? (
              <PollEditor
                poll={null}
                onSaved={(poll) => {
                  polls.reload();
                  select(poll.id);
                }}
                onDeleted={() => undefined}
                onCancel={() => setSearchParams({})}
              />
            ) : selected ? (
              <>
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <PollStatus poll={selected} />
                      {selected.endsAt && <span className="text-xs text-stone-500">Closes {formatDate(selected.endsAt)}</span>}
                    </div>
                    <h2 className="text-lg text-stone-900">{selected.question}</h2>
                  </div>
                  <Tabs
                    value={view}
                    onChange={setView}
                    tabs={[
                      { value: "results", label: "Results" },
                      { value: "edit", label: "Edit" },
                    ]}
                  />
                </div>
                {view === "results" ? (
                  <Results key={selected.id} poll={selected} />
                ) : (
                  <PollEditor
                    poll={selected}
                    onSaved={() => {
                      polls.reload();
                      setView("results");
                    }}
                    onDeleted={() => {
                      setSearchParams({});
                      polls.reload();
                    }}
                    onCancel={() => setView("results")}
                  />
                )}
              </>
            ) : null}
          </div>
        </div>
      )}
    </>
  );
}
