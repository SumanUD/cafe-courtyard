import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { pool } from "../pool.js";
import {
  asBody,
  handleRouteError,
  numericId,
  optionalDate,
  optionalImage,
  optionalInteger,
  optionalString,
  requiredBoolean,
  requiredEmail,
  requiredString,
  ValidationError,
} from "../validation.js";

const commentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many comments. Please try again later." },
});

const voteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many votes from this connection. Please try again later." },
});

const discussionFields = `
  d.id::text, d.title, d.prompt, d.category, d.image, d.author,
  d.is_featured AS "isFeatured", d.is_open AS "isOpen",
  d.is_published AS "isPublished", d.sort_order AS "sortOrder",
  d.created_at AS "createdAt"
`;
const discussionOrder = "ORDER BY d.is_featured DESC, d.sort_order ASC, d.created_at DESC";
const commentStatuses = ["pending", "approved", "rejected"];

function countFor(status: string) {
  return `(SELECT count(*) FROM discussion_comments c
    WHERE c.discussion_id = d.id AND c.status = '${status}')::int`;
}

function parseDiscussion(input: unknown) {
  const body = asBody(input, "Discussion");
  const image = optionalString(body, "image", 2048);
  optionalImage(image, "image");
  return [
    requiredString(body, "title", 200),
    optionalString(body, "prompt", 4000),
    optionalString(body, "category", 80),
    image,
    optionalString(body, "author", 120),
    requiredBoolean(body, "isFeatured"),
    requiredBoolean(body, "isOpen"),
    requiredBoolean(body, "isPublished"),
    optionalInteger(body, "sortOrder", -100000, 100000),
  ];
}

const pollSelect = `
  SELECT p.id::text, p.question, p.description, p.is_active AS "isActive",
    to_char(p.ends_at, 'YYYY-MM-DD') AS "endsAt", p.created_at AS "createdAt",
    (p.ends_at IS NOT NULL AND p.ends_at < CURRENT_DATE) AS "isClosed",
    COALESCE((
      SELECT json_agg(json_build_object(
        'id', o.id::text, 'label', o.label, 'description', o.description,
        'image', o.image,
        'votes', (SELECT count(*) FROM poll_votes v WHERE v.option_id = o.id)
      ) ORDER BY o.sort_order, o.id)
      FROM poll_options o WHERE o.poll_id = p.id
    ), '[]') AS options,
    (SELECT count(*) FROM poll_votes v WHERE v.poll_id = p.id)::int AS "totalVotes"
  FROM polls p
`;

async function findPoll(id: string) {
  const { rows } = await pool.query(`${pollSelect} WHERE p.id = $1`, [id]);
  return rows[0];
}

interface PollOptionInput {
  id: string | null;
  label: string;
  description: string;
  image: string;
}

function parsePoll(input: unknown) {
  const body = asBody(input, "Poll");
  if (!Array.isArray(body.options) || body.options.length < 2 || body.options.length > 8) {
    throw new ValidationError("A poll needs between 2 and 8 options.");
  }
  const options: PollOptionInput[] = body.options.map((option) => {
    const values = asBody(option, "Poll option");
    const image = optionalString(values, "image", 2048);
    optionalImage(image, "option image");
    const id = optionalString(values, "id", 20);
    return {
      id: id ? numericId(id) : null,
      label: requiredString(values, "label", 120),
      description: optionalString(values, "description", 300),
      image,
    };
  });
  return {
    question: requiredString(body, "question", 240),
    description: optionalString(body, "description", 600),
    endsAt: optionalDate(body, "endsAt"),
    isActive: requiredBoolean(body, "isActive"),
    options,
  };
}

async function savePoll(id: string | null, poll: ReturnType<typeof parsePoll>) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (poll.isActive) {
      await client.query("UPDATE polls SET is_active = false WHERE is_active AND id <> $1", [id ?? 0]);
    }
    let pollId = id;
    if (pollId) {
      const result = await client.query(
        `UPDATE polls SET question = $2, description = $3, ends_at = $4, is_active = $5
         WHERE id = $1`,
        [pollId, poll.question, poll.description, poll.endsAt, poll.isActive],
      );
      if (result.rowCount === 0) {
        await client.query("ROLLBACK");
        return null;
      }
    } else {
      const { rows } = await client.query(
        `INSERT INTO polls (question, description, ends_at, is_active)
         VALUES ($1, $2, $3, $4) RETURNING id::text`,
        [poll.question, poll.description, poll.endsAt, poll.isActive],
      );
      pollId = rows[0].id as string;
    }

    // Options missing from the submission are removed along with their votes.
    const keptIds = poll.options.flatMap((option) => (option.id ? [option.id] : []));
    await client.query(
      "DELETE FROM poll_options WHERE poll_id = $1 AND NOT (id = ANY($2::bigint[]))",
      [pollId, keptIds],
    );
    for (const [index, option] of poll.options.entries()) {
      if (option.id) {
        await client.query(
          `UPDATE poll_options SET label = $3, description = $4, image = $5, sort_order = $6
           WHERE id = $1 AND poll_id = $2`,
          [option.id, pollId, option.label, option.description, option.image, index],
        );
      } else {
        await client.query(
          `INSERT INTO poll_options (poll_id, label, description, image, sort_order)
           VALUES ($1, $2, $3, $4, $5)`,
          [pollId, option.label, option.description, option.image, index],
        );
      }
    }
    await client.query("COMMIT");
    return findPoll(pollId);
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export const circlePublic = Router();

circlePublic.get("/discussions", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${discussionFields}, ${countFor("approved")} AS "commentCount"
       FROM discussions d WHERE d.is_published = true ${discussionOrder}`,
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

circlePublic.get("/discussions/:id/comments", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT c.id::text, c.name, c.comment, c.created_at AS "createdAt"
       FROM discussion_comments c
       JOIN discussions d ON d.id = c.discussion_id AND d.is_published = true
       WHERE c.discussion_id = $1 AND c.status = 'approved'
       ORDER BY c.created_at DESC`,
      [numericId(req.params.id)],
    );
    res.json(rows);
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circlePublic.post("/discussions/:id/comments", commentLimiter, async (req, res, next) => {
  try {
    const body = asBody(req.body, "Comment");
    // Honeypot field: bots fill it, people never see it.
    if (typeof body.website === "string" && body.website.trim()) {
      res.status(201).json({ submitted: true });
      return;
    }
    const discussionId = numericId(req.params.id);
    const name = requiredString(body, "name", 80);
    const email = requiredEmail(body);
    const comment = requiredString(body, "comment", 2000);
    const { rows } = await pool.query(
      "SELECT is_open AS \"isOpen\" FROM discussions WHERE id = $1 AND is_published = true",
      [discussionId],
    );
    if (!rows[0]) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }
    if (!rows[0].isOpen) {
      res.status(403).json({ error: "This conversation is closed for new comments." });
      return;
    }
    await pool.query(
      `INSERT INTO discussion_comments (discussion_id, name, email, comment)
       VALUES ($1, $2, $3, $4)`,
      [discussionId, name, email, comment],
    );
    res.status(201).json({ submitted: true });
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circlePublic.get("/polls/active", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`${pollSelect} WHERE p.is_active LIMIT 1`);
    res.json(rows[0] || null);
  } catch (error) {
    next(error);
  }
});

circlePublic.post("/polls/:id/vote", voteLimiter, async (req, res, next) => {
  try {
    const body = asBody(req.body, "Vote");
    const pollId = numericId(req.params.id);
    const optionId = numericId(optionalString(body, "optionId", 20));
    const name = requiredString(body, "name", 80);
    const email = requiredEmail(body);
    const phone = optionalString(body, "phone", 20);
    if (phone && !/^\+?[0-9 ()-]{7,20}$/.test(phone)) {
      throw new ValidationError("Enter a valid phone number or leave it blank.");
    }
    const { rows } = await pool.query(
      `SELECT p.is_active AS "isActive",
        (p.ends_at IS NOT NULL AND p.ends_at < CURRENT_DATE) AS "isClosed",
        EXISTS (SELECT 1 FROM poll_options o WHERE o.id = $2 AND o.poll_id = p.id) AS "hasOption"
       FROM polls p WHERE p.id = $1`,
      [pollId, optionId],
    );
    const poll = rows[0];
    if (!poll || !poll.isActive) {
      res.status(404).json({ error: "This poll is not currently running." });
      return;
    }
    if (poll.isClosed) {
      res.status(403).json({ error: "Voting for this poll has closed." });
      return;
    }
    if (!poll.hasOption) {
      throw new ValidationError("Choose one of the poll options.");
    }
    await pool.query(
      `INSERT INTO poll_votes (poll_id, option_id, name, email, phone)
       VALUES ($1, $2, $3, $4, $5)`,
      [pollId, optionId, name, email, phone],
    );
    res.status(201).json(await findPoll(pollId));
  } catch (error) {
    handleRouteError(error, res, next, "This email address has already voted in this poll.");
  }
});

export const circleAdmin = Router();

circleAdmin.get("/discussions", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT ${discussionFields},
        ${countFor("approved")} AS "commentCount",
        ${countFor("pending")} AS "pendingCount",
        ${countFor("rejected")} AS "rejectedCount"
       FROM discussions d ${discussionOrder}`,
    );
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

circleAdmin.post("/discussions", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `INSERT INTO discussions (title, prompt, category, image, author, is_featured, is_open, is_published, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      parseDiscussion(req.body),
    );
    res.status(201).json({ id: String(rows[0].id) });
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circleAdmin.put("/discussions/:id", async (req, res, next) => {
  try {
    const result = await pool.query(
      `UPDATE discussions SET title = $2, prompt = $3, category = $4, image = $5,
        author = $6, is_featured = $7, is_open = $8, is_published = $9, sort_order = $10
       WHERE id = $1`,
      [numericId(req.params.id), ...parseDiscussion(req.body)],
    );
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Discussion not found." });
      return;
    }
    res.json({ id: req.params.id });
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circleAdmin.delete("/discussions/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM discussions WHERE id = $1", [
      numericId(req.params.id),
    ]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Discussion not found." });
      return;
    }
    res.status(204).end();
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circleAdmin.get("/comments", async (req, res, next) => {
  try {
    const conditions: string[] = [];
    const params: string[] = [];
    if (typeof req.query.status === "string" && commentStatuses.includes(req.query.status)) {
      params.push(req.query.status);
      conditions.push(`c.status = $${params.length}`);
    }
    if (typeof req.query.discussionId === "string" && req.query.discussionId) {
      params.push(numericId(req.query.discussionId));
      conditions.push(`c.discussion_id = $${params.length}`);
    }
    const { rows } = await pool.query(
      `SELECT c.id::text, c.discussion_id::text AS "discussionId",
        d.title AS "discussionTitle", c.name, c.email, c.comment, c.status,
        c.created_at AS "createdAt"
       FROM discussion_comments c JOIN discussions d ON d.id = c.discussion_id
       ${conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""}
       ORDER BY c.created_at DESC LIMIT 500`,
      params,
    );
    res.json(rows);
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circleAdmin.patch("/comments", async (req, res, next) => {
  try {
    const body = asBody(req.body, "Moderation update");
    const status = requiredString(body, "status", 20);
    if (!commentStatuses.includes(status)) {
      throw new ValidationError("Status must be pending, approved, or rejected.");
    }
    if (!Array.isArray(body.ids) || body.ids.length === 0 || body.ids.length > 500) {
      throw new ValidationError("Select between 1 and 500 comments.");
    }
    const ids = body.ids.map((id) => numericId(typeof id === "string" ? id : String(id)));
    const result = await pool.query(
      "UPDATE discussion_comments SET status = $1 WHERE id = ANY($2::bigint[])",
      [status, ids],
    );
    res.json({ updated: result.rowCount });
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circleAdmin.delete("/comments/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM discussion_comments WHERE id = $1", [
      numericId(req.params.id),
    ]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Comment not found." });
      return;
    }
    res.status(204).end();
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circleAdmin.get("/polls", async (_req, res, next) => {
  try {
    const { rows } = await pool.query(`${pollSelect} ORDER BY p.is_active DESC, p.created_at DESC`);
    res.json(rows);
  } catch (error) {
    next(error);
  }
});

circleAdmin.post("/polls", async (req, res, next) => {
  try {
    res.status(201).json(await savePoll(null, parsePoll(req.body)));
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circleAdmin.put("/polls/:id", async (req, res, next) => {
  try {
    const poll = await savePoll(numericId(req.params.id), parsePoll(req.body));
    if (!poll) {
      res.status(404).json({ error: "Poll not found." });
      return;
    }
    res.json(poll);
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circleAdmin.delete("/polls/:id", async (req, res, next) => {
  try {
    const result = await pool.query("DELETE FROM polls WHERE id = $1", [numericId(req.params.id)]);
    if (result.rowCount === 0) {
      res.status(404).json({ error: "Poll not found." });
      return;
    }
    res.status(204).end();
  } catch (error) {
    handleRouteError(error, res, next);
  }
});

circleAdmin.get("/polls/:id/votes", async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT v.id::text, v.name, v.email, v.phone, o.label AS "option",
        v.created_at AS "createdAt"
       FROM poll_votes v JOIN poll_options o ON o.id = v.option_id
       WHERE v.poll_id = $1 ORDER BY v.created_at DESC`,
      [numericId(req.params.id)],
    );
    res.json(rows);
  } catch (error) {
    handleRouteError(error, res, next);
  }
});
