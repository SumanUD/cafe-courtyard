import { Fragment } from "react";

type Block =
  | { type: "h2" | "h3" | "paragraph" | "quote"; text: string }
  | { type: "list"; items: string[] }
  | { type: "image"; alt: string; src: string };

/** Parses the lightweight article format: blocks separated by blank lines. */
function parseBlocks(content: string): Block[] {
  return content
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block): Block => {
      const lines = block.split("\n");
      const image = block.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
      if (image) return { type: "image", alt: image[1], src: image[2] };
      if (block.startsWith("### ")) return { type: "h3", text: block.slice(4) };
      if (block.startsWith("## ")) return { type: "h2", text: block.slice(3) };
      if (lines.every((line) => line.startsWith(">"))) {
        return {
          type: "quote",
          text: lines.map((line) => line.replace(/^>\s?/, "")).join("\n"),
        };
      }
      if (lines.every((line) => line.startsWith("- "))) {
        return { type: "list", items: lines.map((line) => line.slice(2)) };
      }
      return { type: "paragraph", text: block };
    });
}

function withLineBreaks(text: string) {
  return text.split("\n").map((line, index) => (
    <Fragment key={index}>
      {index > 0 && <br />}
      {line}
    </Fragment>
  ));
}

function isSafeImage(src: string) {
  return src.startsWith("/uploads/") || /^https?:\/\//.test(src);
}

export default function ArticleContent({ content }: { content: string }) {
  const blocks = parseBlocks(content);

  return (
    <div className="space-y-6 md:space-y-8">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "h2":
            return (
              <h2
                key={index}
                className="font-display text-2xl md:text-3xl text-primary-800 leading-tight pt-4"
              >
                {block.text}
              </h2>
            );
          case "h3":
            return (
              <h3
                key={index}
                className="font-display text-xl md:text-2xl text-primary-700 leading-tight pt-2"
              >
                {block.text}
              </h3>
            );
          case "quote":
            return (
              <blockquote
                key={index}
                className="relative py-6 md:py-8 px-6 md:px-10 bg-background-100 rounded-2xl border-l-4 border-accent-500"
              >
                <i className="ri-double-quotes-l absolute top-3 right-5 text-4xl text-secondary-300" />
                <p className="font-display text-lg md:text-2xl text-primary-800 leading-relaxed">
                  {withLineBreaks(block.text)}
                </p>
              </blockquote>
            );
          case "list":
            return (
              <ul key={index} className="space-y-3 pl-1">
                {block.items.map((item, itemIndex) => (
                  <li
                    key={itemIndex}
                    className="flex gap-3 font-body text-foreground-700 text-base md:text-lg leading-[1.7]"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-accent-500 mt-3 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            );
          case "image":
            if (!isSafeImage(block.src)) return null;
            return (
              <figure key={index} className="-mx-5 md:mx-0">
                <img
                  src={block.src}
                  alt={block.alt}
                  loading="lazy"
                  className="w-full md:rounded-2xl object-cover"
                />
                {block.alt && (
                  <figcaption className="font-body text-sm text-foreground-500 italic text-center mt-3 px-5">
                    {block.alt}
                  </figcaption>
                )}
              </figure>
            );
          default:
            return (
              <p
                key={index}
                className="font-body text-foreground-700 text-base md:text-lg leading-[1.8]"
              >
                {withLineBreaks(block.text)}
              </p>
            );
        }
      })}
    </div>
  );
}
