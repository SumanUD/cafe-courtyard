import { useEffect } from "react";

export interface LightboxImage {
  image: string;
  title: string;
  description?: string;
  category?: string | null;
}

export default function Lightbox({
  items,
  index,
  onClose,
  onChange,
}: {
  items: LightboxImage[];
  index: number;
  onClose: () => void;
  onChange: (index: number) => void;
}) {
  const item = items[index];
  const count = items.length;

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight") onChange((index + 1) % count);
      if (event.key === "ArrowLeft") onChange((index - 1 + count) % count);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, count, onClose, onChange]);

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  if (!item) return null;

  const navButton =
    "absolute top-1/2 -translate-y-1/2 w-11 h-11 md:w-12 md:h-12 rounded-full bg-background-50/10 text-background-50 flex items-center justify-center hover:bg-background-50/25 transition-colors z-10";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title || "Image viewer"}
      className="fixed inset-0 z-[60] bg-primary-950/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 md:p-10"
      onClick={onClose}
    >
      <div className="absolute top-4 left-4 md:top-6 md:left-6 font-body text-sm text-background-300 tracking-wider">
        {index + 1} / {count}
      </div>
      <button
        type="button"
        aria-label="Close"
        className="absolute top-4 right-4 md:top-6 md:right-6 w-10 h-10 rounded-full bg-background-50/10 text-background-50 flex items-center justify-center hover:bg-background-50/25 transition-colors z-10"
        onClick={onClose}
      >
        <i className="ri-close-line text-xl" />
      </button>

      {count > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous image"
            className={`${navButton} left-2 md:left-6`}
            onClick={(event) => {
              event.stopPropagation();
              onChange((index - 1 + count) % count);
            }}
          >
            <i className="ri-arrow-left-s-line text-2xl" />
          </button>
          <button
            type="button"
            aria-label="Next image"
            className={`${navButton} right-2 md:right-6`}
            onClick={(event) => {
              event.stopPropagation();
              onChange((index + 1) % count);
            }}
          >
            <i className="ri-arrow-right-s-line text-2xl" />
          </button>
        </>
      )}

      <figure
        className="flex flex-col items-center max-w-5xl w-full"
        onClick={(event) => event.stopPropagation()}
      >
        <img
          key={item.image}
          src={item.image}
          alt={item.title}
          className="max-h-[72vh] w-auto max-w-full object-contain rounded-lg shadow-2xl"
        />
        <figcaption className="mt-5 text-center max-w-2xl px-10">
          {item.category && (
            <span className="font-body text-xs uppercase tracking-widest text-secondary-300 block mb-1">
              {item.category}
            </span>
          )}
          {item.title && (
            <p className="font-display text-lg md:text-xl text-background-50">{item.title}</p>
          )}
          {item.description && (
            <p className="font-body text-background-300 text-sm md:text-base mt-1 leading-relaxed">
              {item.description}
            </p>
          )}
        </figcaption>
      </figure>
    </div>
  );
}
