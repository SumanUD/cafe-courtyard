import { Router } from "express";
import { pool } from "../pool.js";
import {
  asBody,
  handleRouteError,
  optionalImage,
  optionalInteger,
  optionalString,
  requiredBoolean,
  requiredString,
  slugValue,
  stringList,
  ValidationError,
} from "../validation.js";

export const dishFields = `
  id, slug, name, category, tagline, image, gallery, story, origin,
  ingredients, method, chef_notes AS "chefNotes", chef_name AS "chefName",
  pairings, dietary, prep_time AS "prepTime", cook_time AS "cookTime",
  serves, difficulty, spice_level AS "spiceLevel", price,
  related_story_slug AS "relatedStorySlug", featured,
  is_published AS "isPublished", sort_order AS "sortOrder",
  seo_title AS "seoTitle", seo_description AS "seoDescription",
  created_at AS "createdAt"
`;

const difficulties = ["", "Easy", "Medium", "Challenging"];

function parseDish(input: unknown) {
  const body = asBody(input, "Dish data");
  const image = requiredString(body, "image", 2048);
  optionalImage(image, "image");
  const gallery = stringList(body, "gallery", 12, 2048);
  gallery.forEach((url) => optionalImage(url, "gallery"));
  const difficulty = optionalString(body, "difficulty", 20);
  if (!difficulties.includes(difficulty)) {
    throw new ValidationError("Difficulty must be Easy, Medium, or Challenging.");
  }
  const relatedStorySlug = optionalString(body, "relatedStorySlug", 160);
  if (relatedStorySlug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(relatedStorySlug)) {
    throw new ValidationError("Related story must be an article slug.");
  }

  return [
    slugValue(body),
    requiredString(body, "name", 160),
    requiredString(body, "category", 100),
    optionalString(body, "tagline", 240),
    image,
    JSON.stringify(gallery),
    optionalString(body, "story", 20000),
    optionalString(body, "origin", 120),
    JSON.stringify(stringList(body, "ingredients", 60, 200)),
    JSON.stringify(stringList(body, "method", 40, 1000)),
    optionalString(body, "chefNotes", 4000),
    optionalString(body, "chefName", 120),
    JSON.stringify(stringList(body, "pairings", 20, 120)),
    JSON.stringify(stringList(body, "dietary", 10, 40)),
    optionalString(body, "prepTime", 40),
    optionalString(body, "cookTime", 40),
    optionalString(body, "serves", 40),
    difficulty,
    optionalInteger(body, "spiceLevel", 0, 3),
    optionalString(body, "price", 40),
    relatedStorySlug,
    requiredBoolean(body, "featured"),
    requiredBoolean(body, "isPublished"),
    optionalInteger(body, "sortOrder", -100000, 100000),
    optionalString(body, "seoTitle", 200),
    optionalString(body, "seoDescription", 320),
  ];
}

const dishColumns = `
  slug, name, category, tagline, image, gallery, story, origin, ingredients,
  method, chef_notes, chef_name, pairings, dietary, prep_time, cook_time,
  serves, difficulty, spice_level, price, related_story_slug, featured,
  is_published, sort_order, seo_title, seo_description
`;
const dishPlaceholders = Array.from({ length: 26 }, (_, index) => `$${index + 1}`).join(", ");
const dishAssignments = dishColumns
  .split(",")
  .map((column, index) => `${column.trim()} = $${index + 2}`)
  .join(", ");
const conflictMessage = "A dish already uses that slug.";

export const dishesPublic = Router();

dishesPublic.get("/dishes", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${dishFields} FROM dishes WHERE is_published = true
       ORDER BY featured DESC, sort_order ASC, created_at DESC`,
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

dishesPublic.get("/dishes/:slug", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${dishFields} FROM dishes WHERE slug = $1 AND is_published = true`,
      [req.params.slug],
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Dish not found." });
      return;
    }
    res.json(rows[0]);
  } catch (error) {
    next(error);
  }
});

export const dishesAdmin = Router();

dishesAdmin.get("/dishes", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${dishFields} FROM dishes ORDER BY sort_order ASC, created_at DESC`,
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

dishesAdmin.post("/dishes", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `INSERT INTO dishes (${dishColumns}) VALUES (${dishPlaceholders})
       RETURNING ${dishFields}`,
      parseDish(req.body),
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    handleRouteError(error, res, next, conflictMessage);
  }
});

dishesAdmin.put("/dishes/:id", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `UPDATE dishes SET ${dishAssignments} WHERE id = $1 RETURNING ${dishFields}`,
      [req.params.id, ...parseDish(req.body)],
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Dish not found." });
      return;
    }
    res.json(rows[0]);
  } catch (error) {
    handleRouteError(error, res, next, conflictMessage);
  }
});

dishesAdmin.delete("/dishes/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM dishes WHERE id = $1", [req.params.id]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Dish not found." });
      return;
    }
    res.status(204).end();
  } catch (error) {
    next(error);
  }
});
