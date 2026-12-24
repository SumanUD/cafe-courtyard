import { randomUUID } from "node:crypto";
import { pool } from "./pool.js";
import { articles } from "../src/mocks/articles.js";
import { communityDiscussions } from "../src/mocks/community.js";
import { dishes } from "../src/mocks/dishes.js";
import { galleryItems } from "../src/mocks/gallery.js";

export const defaultPages = [
  {
    path: "/",
    title: "Cafe Courtyard — Where Continental Food Becomes Conversation",
    description:
      "A digital destination for continental food, culture, stories, and conversations in New Town, Kolkata.",
  },
  {
    path: "/journal",
    title: "Flavor Files — Cafe Courtyard",
    description:
      "Stories of continental food, culture, chef diaries, and community voices.",
  },
  {
    path: "/the-table",
    title: "Plate Stories — Cafe Courtyard",
    description:
      "Explore Cafe Courtyard's continental dishes through their origins and stories.",
  },
  {
    path: "/dish/:slug",
    title: "Plate Stories — Cafe Courtyard",
    description:
      "Discover the story, ingredients, and inspiration behind Cafe Courtyard dishes.",
  },
  {
    path: "/community",
    title: "The Circle — Cafe Courtyard",
    description:
      "Share food stories and connect with the Cafe Courtyard community.",
  },
  {
    path: "/about",
    title: "About Cafe Courtyard",
    description:
      "Discover Cafe Courtyard's story, philosophy, and community vision.",
  },
  {
    path: "/founder",
    title: "Founder Story — Cafe Courtyard",
    description:
      "Meet Sudarshana Dutt and discover the story behind Cafe Courtyard.",
  },
  {
    path: "/gallery",
    title: "Gallery — Cafe Courtyard",
    description:
      "Explore moments, food, people, and spaces at Cafe Courtyard.",
  },
  {
    path: "/visit",
    title: "Visit Cafe Courtyard — New Town, Kolkata",
    description:
      "Find Cafe Courtyard in New Town, Kolkata, and get in touch or reserve a table.",
  },
];

/** Runs a seed step only once per database, so admin deletions are not undone on restart. */
async function seedOnce(key: string, seed: () => Promise<void>) {
  const { rowCount } = await pool.query(
    "INSERT INTO seed_markers (key) VALUES ($1) ON CONFLICT (key) DO NOTHING",
    [key],
  );
  if (rowCount) await seed();
}

const galleryCategoryNames = ["Food", "People", "Events", "The Space", "Moments"];

export async function seedInitialContent() {
  for (const article of articles) {
    await pool.query(
      `INSERT INTO articles (
        id, slug, title, category, excerpt, content, image, author,
        author_image, reading_time, featured, created_at, is_published
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, true)
      ON CONFLICT (slug) DO NOTHING`,
      [
        article.id || randomUUID(),
        article.slug,
        article.title,
        article.category,
        article.excerpt,
        article.content,
        article.image,
        article.author,
        article.authorImage,
        article.readingTime,
        article.featured,
        article.createdAt,
      ],
    );
  }

  for (const page of defaultPages) {
    await pool.query(
      `INSERT INTO page_seo (path, title, description)
       VALUES ($1, $2, $3)
       ON CONFLICT (path) DO NOTHING`,
      [page.path, page.title, page.description],
    );
  }

  await seedOnce("dishes", async () => {
    for (const [index, dish] of dishes.entries()) {
      await pool.query(
        `INSERT INTO dishes (
          slug, name, category, tagline, image, story, origin, ingredients,
          chef_notes, chef_name, pairings, price, related_story_slug,
          featured, is_published, sort_order
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, true, $15)
        ON CONFLICT (slug) DO NOTHING`,
        [
          dish.slug,
          dish.name,
          dish.category,
          dish.tagline,
          dish.image,
          dish.story,
          dish.origin,
          JSON.stringify(dish.ingredients),
          dish.chefNotes,
          "Chef Arjun Mehta",
          JSON.stringify(dish.pairings),
          dish.price,
          dish.relatedStorySlug,
          index < 2,
          index,
        ],
      );
    }
  });

  await seedOnce("gallery", async () => {
    for (const [index, name] of galleryCategoryNames.entries()) {
      await pool.query(
        `INSERT INTO gallery_categories (name, slug, sort_order) VALUES ($1, $2, $3)
         ON CONFLICT DO NOTHING`,
        [name, name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), index],
      );
    }
    for (const [index, item] of galleryItems.entries()) {
      await pool.query(
        `INSERT INTO gallery_items (title, description, image, category_id, featured, sort_order)
         VALUES ($1, $2, $3, (SELECT id FROM gallery_categories WHERE name = $4), true, $5)`,
        [item.title, item.description, item.image, item.category, index],
      );
    }
  });

  await seedOnce("discussions", async () => {
    for (const [index, discussion] of communityDiscussions.entries()) {
      const featured = discussion.category === "Discussion of the Week";
      await pool.query(
        `INSERT INTO discussions (title, prompt, category, author, is_featured, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          discussion.title,
          discussion.excerpt,
          featured ? "Discussion of the Week" : discussion.category,
          discussion.author,
          featured,
          index,
        ],
      );
    }
  });

  await seedOnce("poll", async () => {
    const { rows } = await pool.query(
      `INSERT INTO polls (question, description, is_active)
       VALUES ($1, $2, true) RETURNING id`,
      [
        "Which continental dish should we feature next?",
        "Your vote shapes the next story on Plate Stories.",
      ],
    );
    const options = ["Bacon Wrapped Prawns", "English Breakfast", "Chicken Ala Kiev"];
    for (const [index, label] of options.entries()) {
      await pool.query(
        "INSERT INTO poll_options (poll_id, label, sort_order) VALUES ($1, $2, $3)",
        [rows[0].id, label, index],
      );
    }
  });
}
