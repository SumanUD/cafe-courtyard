import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { useApi } from "@/hooks/useApi";
import type { ContactSubmission } from "@/types/article";
import { errorMessage, formatDate, useAdmin } from "./helpers";
import {
  Button,
  Card,
  EmptyState,
  ErrorBlock,
  LoadingBlock,
  PageHeader,
  SearchInput,
  Tabs,
} from "./ui";

export default function MessagesSection() {
  const { notify, refreshStats } = useAdmin();
  const contacts = useApi<ContactSubmission[]>("/api/admin/contacts");
  const [filter, setFilter] = useState<"unread" | "all">("all");
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const all = contacts.data || [];
  const visible = all.filter(
    (contact) =>
      (filter === "all" || !contact.isRead) &&
      `${contact.name} ${contact.email} ${contact.message}`.toLowerCase().includes(query.toLowerCase()),
  );

  async function setRead(contact: ContactSubmission, isRead: boolean) {
    try {
      await apiRequest(`/api/admin/contacts/${contact.id}`, { method: "PATCH", body: JSON.stringify({ isRead }) });
      contacts.setData(all.map((item) => (item.id === contact.id ? { ...item, isRead } : item)));
      refreshStats();
    } catch (error) {
      notify(errorMessage(error), "error");
    }
  }

  async function remove(contact: ContactSubmission) {
    if (!window.confirm(`Delete the message from ${contact.name}?`)) return;
    try {
      await apiRequest(`/api/admin/contacts/${contact.id}`, { method: "DELETE" });
      contacts.setData(all.filter((item) => item.id !== contact.id));
      refreshStats();
      notify("Message deleted.");
    } catch (error) {
      notify(errorMessage(error), "error");
    }
  }

  function toggleOpen(contact: ContactSubmission) {
    const opening = openId !== contact.id;
    setOpenId(opening ? contact.id : null);
    if (opening && !contact.isRead) void setRead(contact, true);
  }

  return (
    <>
      <PageHeader title="Messages" description="Submissions from the contact form on the Visit page." />
      {contacts.status === "error" && <ErrorBlock message={contacts.error} onRetry={contacts.reload} />}
      <Card bodyClassName="">
        <div className="flex flex-col gap-3 border-b border-stone-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <Tabs
            value={filter}
            onChange={setFilter}
            tabs={[
              { value: "all", label: "All", count: all.length },
              { value: "unread", label: "Unread", count: all.filter((contact) => !contact.isRead).length },
            ]}
          />
          <SearchInput value={query} onChange={setQuery} placeholder="Search messages…" />
        </div>
        {contacts.status === "loading" ? (
          <LoadingBlock />
        ) : visible.length === 0 ? (
          <EmptyState icon="ri-inbox-line" title={filter === "unread" ? "No unread messages" : "No messages yet"} />
        ) : (
          <ul className="divide-y divide-stone-100">
            {visible.map((contact) => {
              const open = openId === contact.id;
              return (
                <li key={contact.id}>
                  <button type="button" onClick={() => toggleOpen(contact)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-stone-50">
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${contact.isRead ? "bg-transparent" : "bg-primary-600"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className={`truncate text-sm ${contact.isRead ? "text-stone-700" : "font-semibold text-stone-900"}`}>{contact.name}</span>
                        <span className="shrink-0 text-xs text-stone-400">{formatDate(contact.createdAt, true)}</span>
                      </span>
                      <span className={`mt-0.5 block text-sm text-stone-500 ${open ? "" : "truncate"}`}>{open ? contact.email : contact.message}</span>
                    </span>
                  </button>
                  {open && (
                    <div className="pb-4 pl-9 pr-4">
                      <p className="whitespace-pre-wrap rounded-lg bg-stone-50 p-4 text-sm leading-relaxed text-stone-700">{contact.message}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a href={`mailto:${contact.email}?subject=${encodeURIComponent("Re: your message to Cafe Courtyard")}`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary-700 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-primary-800">
                          <i className="ri-reply-line" /> Reply
                        </a>
                        <Button size="sm" variant="secondary" icon={contact.isRead ? "ri-mail-unread-line" : "ri-mail-open-line"} onClick={() => void setRead(contact, !contact.isRead)}>
                          Mark {contact.isRead ? "unread" : "read"}
                        </Button>
                        <Button size="sm" variant="ghost" icon="ri-delete-bin-line" onClick={() => void remove(contact)}>
                          Delete
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
