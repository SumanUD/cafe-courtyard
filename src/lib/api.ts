export async function apiRequest<T>(
  path: string,
  options: Parameters<typeof fetch>[1] = {},
): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(
      typeof payload?.error === "string"
        ? payload.error
        : `Request failed (${response.status}).`,
    );
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

/** Uploads an image file to the admin media store and returns its public URL. */
export async function uploadImage(file: File): Promise<string> {
  const response = await fetch("/api/admin/uploads", {
    method: "POST",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      typeof payload?.error === "string" ? payload.error : `Upload failed (${response.status}).`,
    );
  }
  return payload.url as string;
}
