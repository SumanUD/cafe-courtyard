import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { uploadImage } from "@/lib/api";
import { errorMessage, inputClass, useAdmin } from "./helpers";

/* ─── Layout primitives ─── */

export function PageHeader({
  title,
  description,
  actions,
  back,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  back?: { to: string; label: string };
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {back && (
          <Link
            to={back.to}
            className="mb-2 inline-flex items-center gap-1 text-sm text-stone-500 hover:text-stone-800"
          >
            <i className="ri-arrow-left-line" />
            {back.label}
          </Link>
        )}
        <h1 className="text-2xl text-stone-900">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-stone-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({
  title,
  description,
  actions,
  children,
  className = "",
  bodyClassName = "p-5",
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={`rounded-xl border border-stone-200 bg-white shadow-sm ${className}`}>
      {(title || actions) && (
        <header className="flex items-start justify-between gap-3 border-b border-stone-100 px-5 py-4">
          <div>
            {title && <h2 className="text-sm text-stone-900">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-stone-500">{description}</p>}
          </div>
          {actions}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

type ButtonVariant = "primary" | "secondary" | "danger" | "ghost";

const buttonVariants: Record<ButtonVariant, string> = {
  primary: "bg-primary-700 text-white hover:bg-primary-800 shadow-sm",
  secondary: "border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 shadow-sm",
  danger: "border border-red-200 bg-white text-red-700 hover:bg-red-50",
  ghost: "text-stone-600 hover:bg-stone-100",
};

export function Button({
  variant = "primary",
  size = "md",
  icon,
  children,
  className = "",
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: "sm" | "md";
  icon?: string;
}) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        size === "sm" ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-sm"
      } ${buttonVariants[variant]} ${className}`}
      {...props}
    >
      {icon && <i className={`${icon} ${size === "sm" ? "text-sm" : "text-base"}`} />}
      {children}
    </button>
  );
}

export function LinkButton({
  to,
  icon,
  children,
  variant = "primary",
}: {
  to: string;
  icon?: string;
  children: ReactNode;
  variant?: ButtonVariant;
}) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${buttonVariants[variant]}`}
    >
      {icon && <i className={`${icon} text-base`} />}
      {children}
    </Link>
  );
}

const badgeTones = {
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
  red: "bg-red-50 text-red-700 ring-red-600/20",
  stone: "bg-stone-100 text-stone-600 ring-stone-500/20",
  blue: "bg-sky-50 text-sky-700 ring-sky-600/20",
};

export function Badge({
  tone = "stone",
  icon,
  children,
}: {
  tone?: keyof typeof badgeTones;
  icon?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeTones[tone]}`}
    >
      {icon && <i className={icon} />}
      {children}
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-stone-100 text-xl text-stone-400">
        <i className={icon} />
      </div>
      <p className="text-sm font-medium text-stone-800">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-stone-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingBlock({ label = "Loading…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-stone-500">
      <i className="ri-loader-4-line animate-spin text-lg" />
      {label}
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
      <span>{message}</span>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} icon="ri-refresh-line">
          Retry
        </Button>
      )}
    </div>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
}) {
  return (
    <div className="relative">
      <i className="ri-search-line pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
      <input
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-stone-300 bg-white py-2 pl-9 pr-3 text-sm text-stone-900 placeholder:text-stone-400 focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-600/15 sm:w-64"
      />
    </div>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  tabs,
}: {
  value: T;
  onChange: (value: NoInfer<T>) => void;
  tabs: { value: NoInfer<T>; label: string; count?: number }[];
}) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-lg bg-stone-100 p-1" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={value === tab.value}
          onClick={() => onChange(tab.value)}
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            value === tab.value ? "bg-white text-stone-900 shadow-sm" : "text-stone-500 hover:text-stone-800"
          }`}
        >
          {tab.label}
          {tab.count !== undefined && (
            <span
              className={`rounded-full px-1.5 text-xs ${
                value === tab.value ? "bg-primary-100 text-primary-800" : "bg-stone-200 text-stone-600"
              }`}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

/** Slide-over panel used for quick edits without leaving a list. */
export function Drawer({
  open,
  title,
  onClose,
  children,
  footer,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-[1px]" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="relative flex h-full w-full max-w-lg flex-col bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <h2 className="text-base text-stone-900">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100"
          >
            <i className="ri-close-line text-lg" />
          </button>
        </header>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">{children}</div>
        {footer && <footer className="flex items-center justify-between gap-2 border-t border-stone-200 px-5 py-3">{footer}</footer>}
      </aside>
    </div>
  );
}

/* ─── Form fields ─── */


function FieldShell({
  label,
  hint,
  children,
  counter,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  counter?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline justify-between gap-2 text-sm font-medium text-stone-700">
        {label}
        {counter && <span className="text-xs font-normal text-stone-400">{counter}</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

export function TextField({
  label,
  value,
  onChange,
  hint,
  type = "text",
  required = false,
  maxLength,
  placeholder,
  list,
  showCount = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  type?: string;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  list?: string;
  showCount?: boolean;
}) {
  return (
    <FieldShell
      label={label}
      hint={hint}
      counter={showCount && maxLength ? `${value.length}/${maxLength}` : undefined}
    >
      <input
        className={inputClass}
        type={type}
        value={value}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
        list={list}
        onChange={(event) => onChange(event.target.value)}
      />
    </FieldShell>
  );
}

export function TextAreaField({
  label,
  value,
  onChange,
  hint,
  rows = 4,
  required = false,
  maxLength,
  placeholder,
  showCount = false,
  textareaRef,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  rows?: number;
  required?: boolean;
  maxLength?: number;
  placeholder?: string;
  showCount?: boolean;
  textareaRef?: React.Ref<HTMLTextAreaElement>;
  className?: string;
}) {
  return (
    <FieldShell
      label={label}
      hint={hint}
      counter={showCount && maxLength ? `${value.length}/${maxLength}` : undefined}
    >
      <textarea
        ref={textareaRef}
        className={`${inputClass} ${className}`}
        value={value}
        rows={rows}
        required={required}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </FieldShell>
  );
}

export function SelectField({
  label,
  value,
  onChange,
  options,
  hint,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
  hint?: string;
}) {
  return (
    <FieldShell label={label} hint={hint}>
      <select className={inputClass} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function NumberField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  hint?: string;
}) {
  return (
    <FieldShell label={label} hint={hint}>
      <input
        className={inputClass}
        type="number"
        step={1}
        value={Number.isFinite(value) ? value : 0}
        onChange={(event) => onChange(Math.trunc(Number(event.target.value) || 0))}
      />
    </FieldShell>
  );
}

/** Switch-style boolean control. */
export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4">
      <span>
        <span className="block text-sm font-medium text-stone-800">{label}</span>
        {description && <span className="block text-xs text-stone-500">{description}</span>}
      </span>
      <span className="relative mt-0.5 inline-flex shrink-0">
        <input
          type="checkbox"
          className="peer sr-only"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="h-5 w-9 rounded-full bg-stone-300 transition-colors peer-checked:bg-primary-600 peer-focus-visible:ring-2 peer-focus-visible:ring-primary-600/30" />
        <span className="absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform peer-checked:translate-x-4" />
      </span>
    </label>
  );
}

/** Chip-style multi-select for a fixed vocabulary (e.g. dietary tags). */
export function TagPicker({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-stone-700">{label}</p>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = value.includes(option);
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(active ? value.filter((item) => item !== option) : [...value, option])}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border-primary-600 bg-primary-50 text-primary-800"
                  : "border-stone-300 bg-white text-stone-600 hover:border-stone-400"
              }`}
            >
              {active && <i className="ri-check-line mr-1" />}
              {option}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Editable ordered list of short text entries (ingredients, steps, pairings…). */
export function ListEditor({
  label,
  items,
  onChange,
  placeholder,
  numbered = false,
  multiline = false,
  hint,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
  numbered?: boolean;
  multiline?: boolean;
  hint?: string;
}) {
  const [draft, setDraft] = useState("");

  function add() {
    const value = draft.trim();
    if (!value) return;
    onChange([...items, value]);
    setDraft("");
  }

  function move(index: number, offset: number) {
    const next = [...items];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    onChange(next);
  }

  return (
    <div>
      <p className="mb-2 text-sm font-medium text-stone-700">{label}</p>
      {items.length > 0 && (
        <ol className="mb-2 space-y-1.5">
          {items.map((item, index) => (
            <li key={index} className="group flex items-start gap-2">
              <span className="mt-2 w-6 shrink-0 text-right text-xs font-medium text-stone-400">
                {numbered ? `${index + 1}.` : <i className="ri-circle-fill text-[6px]" />}
              </span>
              {multiline ? (
                <textarea
                  className={`${inputClass} min-h-[60px]`}
                  value={item}
                  rows={2}
                  onChange={(event) => onChange(items.map((value, i) => (i === index ? event.target.value : value)))}
                />
              ) : (
                <input
                  className={inputClass}
                  value={item}
                  onChange={(event) => onChange(items.map((value, i) => (i === index ? event.target.value : value)))}
                />
              )}
              <div className="flex shrink-0 items-center pt-1 opacity-60 group-hover:opacity-100">
                <button type="button" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)} className="h-7 w-7 rounded text-stone-500 hover:bg-stone-100 disabled:opacity-30">
                  <i className="ri-arrow-up-s-line" />
                </button>
                <button type="button" aria-label="Move down" disabled={index === items.length - 1} onClick={() => move(index, 1)} className="h-7 w-7 rounded text-stone-500 hover:bg-stone-100 disabled:opacity-30">
                  <i className="ri-arrow-down-s-line" />
                </button>
                <button type="button" aria-label="Remove" onClick={() => onChange(items.filter((_, i) => i !== index))} className="h-7 w-7 rounded text-stone-500 hover:bg-red-50 hover:text-red-600">
                  <i className="ri-close-line" />
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="flex gap-2">
        {multiline ? (
          <textarea
            className={`${inputClass} min-h-[60px]`}
            rows={2}
            value={draft}
            placeholder={placeholder}
            onChange={(event) => setDraft(event.target.value)}
          />
        ) : (
          <input
            className={inputClass}
            value={draft}
            placeholder={placeholder}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                add();
              }
            }}
          />
        )}
        <Button variant="secondary" icon="ri-add-line" onClick={add} className="self-start">
          Add
        </Button>
      </div>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

/* ─── Image uploads ─── */

const acceptedImages = "image/jpeg,image/png,image/webp,image/gif,image/avif";

function useUploader() {
  const { notify } = useAdmin();
  const [uploading, setUploading] = useState(false);
  async function upload(files: File[]) {
    setUploading(true);
    const urls: string[] = [];
    try {
      for (const file of files) {
        urls.push(await uploadImage(file));
      }
    } catch (error) {
      notify(errorMessage(error), "error");
    } finally {
      setUploading(false);
    }
    return urls;
  }
  return { uploading, upload };
}

/** Single image upload with drag & drop, preview, replace and remove. */
export function ImageUpload({
  label,
  value,
  onChange,
  hint,
  aspect = "aspect-[4/3]",
  required = false,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (url: string) => void;
  hint?: string;
  aspect?: string;
  required?: boolean;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { uploading, upload } = useUploader();
  const [dragging, setDragging] = useState(false);

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const [url] = await upload([files[0]]);
    if (url) onChange(url);
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium text-stone-700">
        {label}
        {required && <span className="text-red-600"> *</span>}
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={acceptedImages}
        className="hidden"
        onChange={(event) => {
          void handleFiles(event.target.files);
          event.target.value = "";
        }}
      />
      {value ? (
        <div className={`group relative overflow-hidden rounded-lg border border-stone-200 bg-stone-100 ${aspect}`}>
          <img src={value} alt="" className="h-full w-full object-cover" />
          <div className={`absolute inset-0 flex items-center justify-center gap-2 bg-stone-900/50 ${compact ? "flex-col" : ""} opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100`}>
            <Button variant="secondary" size="sm" icon="ri-upload-2-line" onClick={() => inputRef.current?.click()} disabled={uploading}>
              Replace
            </Button>
            <Button variant="danger" size="sm" icon="ri-delete-bin-line" onClick={() => onChange("")}>
              Remove
            </Button>
          </div>
          {uploading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm text-stone-600">
              <i className="ri-loader-4-line mr-2 animate-spin" /> Uploading…
            </div>
          )}
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            void handleFiles(event.dataTransfer.files);
          }}
          disabled={uploading}
          className={`flex w-full flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 text-center transition-colors ${aspect} ${
            dragging ? "border-primary-500 bg-primary-50" : "border-stone-300 bg-stone-50 hover:border-stone-400"
          }`}
        >
          <i className={`${uploading ? "ri-loader-4-line animate-spin" : "ri-image-add-line"} mb-2 text-2xl text-stone-400`} />
          <span className="text-sm font-medium text-stone-700">
            {uploading ? "Uploading…" : compact ? "Upload" : "Click to upload or drag an image"}
          </span>
          {!compact && <span className="mt-0.5 text-xs text-stone-500">JPEG, PNG, WebP, GIF or AVIF · up to 10 MB</span>}
        </button>
      )}
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

/** Ordered set of images (e.g. a dish gallery). */
export function MultiImageUpload({
  label,
  value,
  onChange,
  max = 12,
}: {
  label: string;
  value: string[];
  onChange: (urls: string[]) => void;
  max?: number;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { uploading, upload } = useUploader();

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const urls = await upload(Array.from(files).slice(0, max - value.length));
    if (urls.length) onChange([...value, ...urls]);
  }

  function move(index: number, offset: number) {
    const next = [...value];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    onChange(next);
  }

  return (
    <div>
      <p className="mb-1.5 flex justify-between text-sm font-medium text-stone-700">
        {label}
        <span className="text-xs font-normal text-stone-400">
          {value.length}/{max}
        </span>
      </p>
      <input
        ref={inputRef}
        type="file"
        accept={acceptedImages}
        multiple
        className="hidden"
        onChange={(event) => {
          void handleFiles(event.target.files);
          event.target.value = "";
        }}
      />
      <div className="grid grid-cols-3 gap-2">
        {value.map((url, index) => (
          <div key={`${url}-${index}`} className="group relative aspect-square overflow-hidden rounded-lg border border-stone-200 bg-stone-100">
            <img src={url} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-stone-900/70 to-transparent p-1 opacity-0 transition-opacity group-hover:opacity-100">
              <button type="button" aria-label="Move left" disabled={index === 0} onClick={() => move(index, -1)} className="h-6 w-6 rounded bg-white/90 text-xs text-stone-700 disabled:opacity-40">
                <i className="ri-arrow-left-s-line" />
              </button>
              <button type="button" aria-label="Remove image" onClick={() => onChange(value.filter((_, i) => i !== index))} className="h-6 w-6 rounded bg-white/90 text-xs text-red-600">
                <i className="ri-delete-bin-line" />
              </button>
              <button type="button" aria-label="Move right" disabled={index === value.length - 1} onClick={() => move(index, 1)} className="h-6 w-6 rounded bg-white/90 text-xs text-stone-700 disabled:opacity-40">
                <i className="ri-arrow-right-s-line" />
              </button>
            </div>
          </div>
        ))}
        {value.length < max && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
            className="flex aspect-square flex-col items-center justify-center rounded-lg border-2 border-dashed border-stone-300 bg-stone-50 text-stone-500 hover:border-stone-400"
          >
            <i className={`${uploading ? "ri-loader-4-line animate-spin" : "ri-add-line"} text-xl`} />
            <span className="text-xs">{uploading ? "Uploading" : "Add"}</span>
          </button>
        )}
      </div>
    </div>
  );
}

/** Sticky save bar for editors with unsaved-changes indicator. */
export function SaveBar({
  dirty,
  saving,
  onDelete,
  submitLabel = "Save changes",
  extra,
}: {
  dirty: boolean;
  saving: boolean;
  onDelete?: () => void;
  submitLabel?: string;
  extra?: ReactNode;
}) {
  return (
    <div className="sticky bottom-0 z-20 -mx-4 mt-6 border-t border-stone-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-sm">
          {onDelete && (
            <Button variant="danger" icon="ri-delete-bin-line" onClick={onDelete}>
              Delete
            </Button>
          )}
          {dirty ? (
            <span className="flex items-center gap-1.5 text-amber-700">
              <span className="h-2 w-2 rounded-full bg-amber-500" /> Unsaved changes
            </span>
          ) : (
            <span className="text-stone-400">All changes saved</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {extra}
          <Button type="submit" icon="ri-save-3-line" disabled={saving}>
            {saving ? "Saving…" : submitLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}
