import { useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { Poll } from "@/types/content";

const storageKey = "cafe-courtyard:poll-vote";

const fieldClass =
  "w-full rounded-xl border border-primary-400/40 bg-primary-800/40 px-4 py-3 font-body text-base text-background-50 placeholder:text-background-400 focus:border-secondary-300 focus:outline-none focus:ring-2 focus:ring-secondary-300/30 transition";

function readStoredVote(pollId: string): string | null {
  try {
    const stored = JSON.parse(window.localStorage.getItem(storageKey) || "null");
    return stored?.pollId === pollId && typeof stored.optionId === "string" ? stored.optionId : null;
  } catch {
    return null;
  }
}

function storeVote(pollId: string, optionId: string) {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({ pollId, optionId }));
  } catch {
    // Storage may be unavailable (private mode); results still show for this visit.
  }
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Results({
  poll,
  votedOptionId,
  voterName,
}: {
  poll: Poll;
  votedOptionId: string | null;
  voterName: string;
}) {
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setAnimate(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const leader = Math.max(...poll.options.map((option) => option.votes), 0);

  return (
    <div>
      {votedOptionId && (
        <p role="status" className="font-display text-xl md:text-2xl text-secondary-200 mb-6 text-center">
          Thanks for voting{voterName ? `, ${voterName}` : ""}!
        </p>
      )}
      {poll.isClosed && (
        <p className="font-body text-background-300 text-center mb-6 flex items-center justify-center gap-2">
          <i className="ri-lock-line" /> Voting has closed — here are the final results.
        </p>
      )}
      <ul className="space-y-4">
        {poll.options.map((option) => {
          const percent = poll.totalVotes ? Math.round((option.votes / poll.totalVotes) * 100) : 0;
          const mine = option.id === votedOptionId;
          const leading = leader > 0 && option.votes === leader;
          return (
            <li key={option.id}>
              <div className="flex items-baseline justify-between gap-3 mb-1.5">
                <span className="font-body text-base md:text-lg text-background-50 flex items-center gap-2">
                  {mine && (
                    <span className="w-5 h-5 rounded-full bg-secondary-400 text-primary-900 flex items-center justify-center text-xs">
                      <i className="ri-check-line" />
                    </span>
                  )}
                  {option.label}
                  {mine && <span className="text-xs text-secondary-300 uppercase tracking-wider">Your vote</span>}
                </span>
                <span className="font-body text-sm text-background-300 whitespace-nowrap">
                  <span className="text-background-50 font-semibold text-base">{percent}%</span>{" "}
                  · {option.votes} {option.votes === 1 ? "vote" : "votes"}
                </span>
              </div>
              <div className="h-3 rounded-full bg-primary-900/50 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-1000 ease-out ${
                    mine ? "bg-secondary-400" : leading ? "bg-background-200" : "bg-background-400/70"
                  }`}
                  style={{ width: animate ? `${percent}%` : "0%" }}
                />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="font-body text-sm text-background-400 text-center mt-6">
        {poll.totalVotes} {poll.totalVotes === 1 ? "vote" : "votes"} cast so far
      </p>
    </div>
  );
}

export default function FoodPoll() {
  const pollResult = useApi<Poll | null>("/api/polls/active");
  const poll = pollResult.data;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [votedOptionId, setVotedOptionId] = useState<string | null>(null);
  const [showResults, setShowResults] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [voterName, setVoterName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [alreadyVoted, setAlreadyVoted] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (!poll) return;
    const stored = readStoredVote(poll.id);
    if (stored) {
      setVotedOptionId(stored);
      setShowResults(true);
    }
    if (window.location.hash === "#poll") {
      document.getElementById("poll")?.scrollIntoView({ behavior: "smooth" });
    }
  }, [poll?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (selectedId) formRef.current?.querySelector("input")?.focus({ preventScroll: true });
  }, [selectedId]);

  if (pollResult.status === "loading") {
    return <div className="h-80 rounded-3xl bg-primary-600/80 animate-pulse" />;
  }
  if (pollResult.status === "error" || !poll) return null;

  const selected = poll.options.find((option) => option.id === selectedId);
  const resultsVisible = poll.isClosed || showResults;

  async function vote(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!poll || !selectedId) return;
    setSubmitting(true);
    setError("");
    setAlreadyVoted(false);
    try {
      const response = await fetch(`/api/polls/${poll.id}/vote`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optionId: selectedId, name, email, phone }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 409) setAlreadyVoted(true);
        throw new Error(typeof payload?.error === "string" ? payload.error : "Your vote could not be recorded.");
      }
      storeVote(poll.id, selectedId);
      pollResult.setData(payload as Poll);
      setVotedOptionId(selectedId);
      setVoterName(name.trim().split(/\s+/)[0] || "");
      setShowResults(true);
    } catch (voteError) {
      setError(voteError instanceof Error ? voteError.message : "Your vote could not be recorded.");
    } finally {
      setSubmitting(false);
    }
  }

  async function seeResults() {
    if (!poll) return;
    try {
      const latest = await apiRequest<Poll | null>("/api/polls/active");
      if (latest) pollResult.setData(latest);
    } catch {
      // Fall back to the poll already loaded.
    }
    setError("");
    setShowResults(true);
  }

  return (
    <div className="relative bg-primary-600 rounded-3xl overflow-hidden">
      <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-secondary-400/10" aria-hidden="true" />
      <div className="absolute -bottom-32 -left-20 w-80 h-80 rounded-full bg-primary-400/10" aria-hidden="true" />
      <div className="relative grid gap-10 lg:grid-cols-[0.9fr_1.1fr] p-7 md:p-12 lg:p-14">
        {/* Intro */}
        <div>
          <div className="inline-flex items-center gap-2 bg-secondary-500/20 text-secondary-200 font-body text-xs uppercase tracking-widest px-3 py-1.5 rounded-full mb-6">
            <i className="ri-bar-chart-horizontal-line" />
            Food Poll of the Month
          </div>
          <h2 className="font-display text-3xl md:text-4xl text-background-50 leading-tight mb-4">
            {poll.question}
          </h2>
          {poll.description && (
            <p className="font-body text-background-300 text-base md:text-lg leading-relaxed mb-6">
              {poll.description}
            </p>
          )}
          <dl className="flex flex-wrap gap-x-8 gap-y-3 font-body text-sm">
            <div>
              <dt className="text-background-400 uppercase tracking-wider text-xs">Votes</dt>
              <dd className="text-background-50 text-2xl font-display">{poll.totalVotes}</dd>
            </div>
            {poll.endsAt && (
              <div>
                <dt className="text-background-400 uppercase tracking-wider text-xs">
                  {poll.isClosed ? "Closed on" : "Voting closes"}
                </dt>
                <dd className="text-background-50 text-2xl font-display">{formatDate(poll.endsAt)}</dd>
              </div>
            )}
          </dl>
          {!resultsVisible && (
            <ol className="mt-8 space-y-2 font-body text-sm text-background-300">
              {["Pick your favourite", "Tell us who you are", "See how the Courtyard voted"].map((step, index) => {
                const current = index === (selected ? 1 : 0);
                return (
                  <li key={step} className="flex items-center gap-3">
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${
                        current ? "bg-secondary-400 text-primary-900" : "bg-primary-800/60 text-background-400"
                      }`}
                    >
                      {index + 1}
                    </span>
                    <span className={current ? "text-background-50" : ""}>{step}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        {/* Interaction */}
        <div className="bg-primary-700/40 rounded-2xl border border-primary-400/20 p-5 md:p-7">
          {resultsVisible ? (
            <>
              <Results poll={poll} votedOptionId={votedOptionId} voterName={voterName} />
              {!votedOptionId && !poll.isClosed && !alreadyVoted && (
                <p className="text-center mt-4">
                  <button
                    type="button"
                    onClick={() => setShowResults(false)}
                    className="font-body text-sm text-secondary-200 underline hover:text-secondary-100"
                  >
                    Back to voting
                  </button>
                </p>
              )}
            </>
          ) : (
            <>
              <div role="radiogroup" aria-label={poll.question} className="grid gap-3 sm:grid-cols-2">
                {poll.options.map((option) => {
                  const active = option.id === selectedId;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setSelectedId(option.id)}
                      className={`group relative text-left rounded-2xl border-2 overflow-hidden transition-all duration-300 ${
                        active
                          ? "border-secondary-400 bg-background-50 shadow-xl shadow-primary-950/20"
                          : "border-primary-400/30 bg-primary-800/30 hover:border-secondary-300/60 hover:bg-primary-800/50"
                      }`}
                    >
                      {option.image && (
                        <img src={option.image} alt="" loading="lazy" className="w-full h-28 object-cover" />
                      )}
                      <span className="flex items-start gap-3 p-4">
                        <span
                          className={`mt-0.5 w-5 h-5 shrink-0 rounded-full border-2 flex items-center justify-center ${
                            active ? "border-primary-600 bg-primary-600" : "border-background-300/60"
                          }`}
                        >
                          {active && <span className="w-2 h-2 rounded-full bg-background-50" />}
                        </span>
                        <span>
                          <span className={`block font-display text-base md:text-lg leading-snug ${active ? "text-primary-800" : "text-background-50"}`}>
                            {option.label}
                          </span>
                          {option.description && (
                            <span className={`block font-body text-sm mt-1 ${active ? "text-foreground-600" : "text-background-300"}`}>
                              {option.description}
                            </span>
                          )}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {selected ? (
                <form ref={formRef} onSubmit={vote} className="mt-6 space-y-3">
                  <p className="font-body text-background-200 text-sm">
                    Voting for <span className="text-secondary-200 font-semibold">{selected.label}</span>. Just a few details:
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      className={fieldClass}
                      aria-label="Name"
                      placeholder="Your name"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      required
                      maxLength={80}
                      autoComplete="name"
                    />
                    <input
                      className={fieldClass}
                      aria-label="Email"
                      type="email"
                      placeholder="Email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      required
                      maxLength={254}
                      autoComplete="email"
                    />
                  </div>
                  <input
                    className={fieldClass}
                    aria-label="Phone (optional)"
                    type="tel"
                    placeholder="Phone (optional)"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    maxLength={20}
                    autoComplete="tel"
                  />
                  {error && (
                    <div role="alert" className="rounded-xl bg-red-100 text-red-800 font-body text-sm px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                      <span>{error}</span>
                      {alreadyVoted && (
                        <button type="button" onClick={seeResults} className="font-semibold underline">
                          See results
                        </button>
                      )}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-4 pt-1">
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 bg-secondary-400 text-primary-900 font-body text-sm font-semibold px-7 py-3 rounded-full hover:bg-secondary-300 transition-colors disabled:opacity-60"
                    >
                      {submitting ? "Casting your vote…" : "Cast my vote"}
                      <i className="ri-arrow-right-line" />
                    </button>
                    <p className="font-body text-xs text-background-400">One vote per email. We never share your details.</p>
                  </div>
                </form>
              ) : (
                <p className="mt-6 font-body text-sm text-background-400 text-center">
                  Select a dish to cast your vote.{" "}
                  <button type="button" onClick={() => setShowResults(true)} className="underline hover:text-background-200">
                    Just show me the results
                  </button>
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
