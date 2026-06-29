import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import request from "supertest";
import type { Express } from "express";
import {
  createTestApp,
  createTestDb,
  testToken,
  type TestContext,
} from "../db/testHarness.js";
import {
  createCategory,
  listCategories,
  updateCategory,
} from "../db/categories.js";

let ctx: TestContext;
let app: Express;
const userId = randomUUID();
const auth = () => `Bearer ${testToken(userId)}`;

beforeEach(async () => {
  ctx = await createTestDb();
  app = createTestApp(ctx.db);
});
afterEach(async () => {
  await ctx.close();
});

describe("categories repository", () => {
  it("creates, lists, archives, and no-op updates a category", async () => {
    const created = await createCategory(ctx.db, userId, {
      name: "Food",
      archived: false,
    });
    expect(created.archived).toBe(false);

    const archived = await updateCategory(ctx.db, userId, created.id, {
      archived: true,
    });
    expect(archived?.archived).toBe(true);

    const noop = await updateCategory(ctx.db, userId, created.id, {});
    expect(noop?.id).toBe(created.id);

    expect(await listCategories(ctx.db, userId)).toHaveLength(1);
    expect(await updateCategory(ctx.db, userId, randomUUID(), { name: "x" })).toBeNull();
  });
});

describe("categories API", () => {
  it("creates and lists a category for the authenticated user", async () => {
    const created = await request(app)
      .post("/api/categories")
      .set("Authorization", auth())
      .send({ name: "Transport", archived: false });
    expect(created.status).toBe(201);

    const listed = await request(app)
      .get("/api/categories")
      .set("Authorization", auth());
    expect(listed.status).toBe(200);
    expect(listed.body).toHaveLength(1);
    expect(listed.body[0].name).toBe("Transport");
  });

  it("rejects an empty category name with 400", async () => {
    const res = await request(app)
      .post("/api/categories")
      .set("Authorization", auth())
      .send({ name: "   " });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("validation_error");
  });

  it("returns 404 when patching an unknown category", async () => {
    const res = await request(app)
      .patch(`/api/categories/${randomUUID()}`)
      .set("Authorization", auth())
      .send({ name: "Renamed" });
    expect(res.status).toBe(404);
  });

  it("patches an existing category name", async () => {
    const created = await request(app)
      .post("/api/categories")
      .set("Authorization", auth())
      .send({ name: "Old" });
    const res = await request(app)
      .patch(`/api/categories/${created.body.id}`)
      .set("Authorization", auth())
      .send({ name: "New" });
    expect(res.status).toBe(200);
    expect(res.body.name).toBe("New");
  });
});
