import type { NextFunction, Response } from "express";

export class ValidationError extends Error {}

export type Body = Record<string, unknown>;

export function asBody(body: unknown, label: string): Body {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError(`${label} must be submitted as an object.`);
  }
  return body as Body;
}

export function requiredString(body: Body, field: string, maxLength: number) {
  const value = body[field];
  if (typeof value !== "string" || !value.trim() || value.length > maxLength) {
    throw new ValidationError(`${field} is required and must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

export function optionalString(body: Body, field: string, maxLength: number) {
  const value = body[field];
  if (value === undefined || value === null) return "";
  if (typeof value !== "string" || value.length > maxLength) {
    throw new ValidationError(`${field} must be at most ${maxLength} characters.`);
  }
  return value.trim();
}

export function requiredBoolean(body: Body, field: string) {
  const value = body[field];
  if (typeof value !== "boolean") {
    throw new ValidationError(`${field} must be a boolean value.`);
  }
  return value;
}

export function optionalInteger(
  body: Body,
  field: string,
  min: number,
  max: number,
  fallback = 0,
) {
  const value = body[field];
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value !== "number" || !Number.isInteger(value) || value < min || value > max) {
    throw new ValidationError(`${field} must be a whole number between ${min} and ${max}.`);
  }
  return value;
}

export function stringList(
  body: Body,
  field: string,
  maxItems: number,
  maxLength: number,
) {
  const value = body[field];
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > maxItems) {
    throw new ValidationError(`${field} must be a list of at most ${maxItems} items.`);
  }
  return value.map((item) => {
    if (typeof item !== "string" || item.length > maxLength) {
      throw new ValidationError(`Each ${field} entry must be at most ${maxLength} characters.`);
    }
    return item.trim();
  }).filter(Boolean);
}

export function optionalUrl(value: string, field: string) {
  if (!value) return;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      throw new Error();
    }
  } catch {
    throw new ValidationError(`${field} must be a valid http or https URL.`);
  }
}

/** Accepts an absolute http(s) URL or a path to a file in the uploads directory. */
export function optionalImage(value: string, field: string) {
  if (!value) return;
  if (/^\/uploads\/[a-zA-Z0-9-]+\.[a-z0-9]+$/.test(value)) return;
  optionalUrl(value, field);
}

export function requiredEmail(body: Body, field = "email") {
  const email = requiredString(body, field, 254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new ValidationError("Enter a valid email address.");
  }
  return email;
}

export function slugValue(body: Body, field = "slug") {
  const slug = requiredString(body, field, 160);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new ValidationError("Slug may contain lowercase letters, numbers, and hyphens.");
  }
  return slug;
}

export function optionalDate(body: Body, field: string) {
  const value = optionalString(body, field, 10);
  if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ValidationError(`${field} must use YYYY-MM-DD format.`);
  }
  return value || null;
}

export function isUniqueViolation(error: unknown): boolean {
  return Boolean(
    error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "23505",
  );
}

/** Translates validation and unique-constraint errors into 4xx responses. */
export function handleRouteError(
  error: unknown,
  res: Response,
  next: NextFunction,
  conflictMessage = "That record already exists.",
) {
  if (isUniqueViolation(error)) {
    res.status(409).json({ error: conflictMessage });
    return;
  }
  if (error instanceof ValidationError) {
    res.status(400).json({ error: error.message });
    return;
  }
  next(error);
}

/** Express params are strings; reject anything that is not a positive integer id. */
export function numericId(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^\d{1,18}$/.test(raw)) {
    throw new ValidationError("Invalid record id.");
  }
  return raw;
}
