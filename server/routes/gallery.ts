import { Router } from "express";
import { pool } from "../pool.js";
import {
  asBody,
  handleRouteError,
  numericId,
  optionalImage,
  optionalInteger,
  optionalString,
  requiredBoolean,
  requiredString,
  ValidationError,
} from "../validation.js";

const categoryFields = `id::text, name, slug, sort_order AS "sortOrder"`;
const itemFields = `
  gallery_items.id::text, title, description, image,
  category_id::text AS "categoryId", gallery_categories.name AS "category",
  featured, is_published AS "isPublished", gallery_items.sort_order AS "sortOrder",
  created_at AS "createdAt"
`;
const itemSelect = `SELECT ${itemFields} FROM gallery_items
  LEFT JOIN gallery_categories ON gallery_categories.id = gallery_items.category_id`;
const itemOrder = "ORDER BY gallery_items.sort_order ASC, gallery_items.created_at DESC";

function slugify(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function parseCategory(input: unknown) {
  const body = asBody(input, "Category");
  const name = requiredString(body, "name", 60);
  const slug = slugify(name);
  if (!slug) throw new ValidationError("Category name must contain letters or numbers.");
  return [name, slug, optionalInteger(body, "sortOrder", -100000, 100000)];
}

function parseItem(input: unknown) {
  const body = asBody(input, "Gallery image");
  const image = requiredString(body, "image", 2048);
  optionalImage(image, "image");
  const categoryId = optionalString(body, "categoryId", 20);
  return [
    optionalString(body, "title", 160),
    optionalString(body, "description", 600),
    image,
    categoryId ? numericId(categoryId) : null,
    requiredBoolean(body, "featured"),
    requiredBoolean(body, "isPublished"),
    optionalInteger(body, "sortOrder", -100000, 100000),
  ];
}

async function findItem(id: string) {
  const { rows } = await pool.query(`${itemSelect} WHERE gallery_items.id = $1`, [id]);
  return rows[0];
}

export const galleryPublic = Router();

galleryPublic.get("/gallery", async (_req, res, next) => {
  try {
    const [categories, items] = await Promise.all([
      pool.query(
        `SELECT ${categoryFields} FROM gallery_categories
         WHERE EXISTS (
           SELECT 1 FROM gallery_items
           WHERE category_id = gallery_categories.id AND is_published = true
         )
         ORDER BY sort_order, name`,
      ),
      pool.query(`${itemSelect} WHERE is_published = true ${itemOrder}`),
    ]);
    res.json({ categories: categories.rows, items: items.rows });
  } catch (error) {
    next(error);
  }
});

export const galleryAdmin = Router();
const categoryConflict = "A category with that name already exists.";

galleryAdmin.get("/gallery", async (_req, res, next) => {
  try {
    const [categories, items] = await Promise.all([
      pool.query(`SELECT ${categoryFields} FROM gallery_categories ORDER BY sort_order, name`),
      pool.query(`${itemSelect} ${itemOrder}`),
    ]);
    res.json({ categories: categories.rows, items: items.rows });
  } catch (error) {
    next(error);
  }
});

galleryAdmin.post("/gallery/categories", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `INSERT INTO gallery_categories (name, slug, sort_order) VALUES ($1, $2, $3)
       RETURNING ${categoryFields}`,
      parseCategory(req.body),
    );
    res.status(201).json(rows[0]);
  } catch (error) {
    handleRouteError(error, res, next, categoryConflict);
  }
});

galleryAdmin.put("/gallery/categories/:id", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `UPDATE gallery_categories SET name = $2, slug = $3, sort_order = $4
       WHERE id = $1 RETURNING ${categoryFields}`,
      [numericId(req.params.id), ...parseCategory(req.body)],
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Category not found." });
      return;
    }
    res.json(rows[0]);
  } catch (error) {
    handleRouteError(error, res, next, categoryConflict);
  }
});

galleryAdmin.delete("/gallery/categories/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM gallery_categories WHERE id = $1", [
      numericId(req.params.id),
    ]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Category not found." });
      return;
    }
    res.status(204).end();
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

galleryAdmin.post("/gallery/items", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `INSERT INTO gallery_items (title, description, image, category_id, featured, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      parseItem(req.body),
    );
    res.status(201).json(await findItem(rows[0].id));
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

galleryAdmin.put("/gallery/items/:id", async (req, res, next) => {
  try {
    const id = numericId(req.params.id);
    const result = await pool.query(
      `UPDATE gallery_items SET title = $2, description = $3, image = $4,
        category_id = $5, featured = $6, is_published = $7, sort_order = $8
       WHERE id = $1`,
      [id, ...parseItem(req.body)],
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Gallery image not found." });
      return;
    }
    res.json(await findItem(id));
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

galleryAdmin.delete("/gallery/items/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM gallery_items WHERE id = $1", [
      numericId(req.params.id),
    ]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Gallery image not found." });
      return;
    }
    res.status(204).end();
  } catch (error) {
    handleRouteError(error, res, next);
  }
});
