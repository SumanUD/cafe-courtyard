function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export default function AuthorAvatar({
  name,
  image,
  className = "w-10 h-10 text-sm",
}: {
  name: string;
  image: string;
  className?: string;
}) {
  if (image) {
    return (
      <img
        src={image}
        alt={name}
        className={`${className} rounded-full object-cover shrink-0`}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className={`${className} rounded-full bg-secondary-200 text-accent-700 font-body font-semibold flex items-center justify-center shrink-0`}
    >
      {initials(name) || "CC"}
    </span>
  );
}
