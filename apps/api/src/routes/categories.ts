/**
 * Category CRUD endpoints (TechSpec "API Endpoints"). Mounted under the
 * authenticated `/api` router.
 */

import { Router } from "express";
import { validateCreateCategory } from "@pft/shared";
import type { UpdateCategoryInput } from "@pft/shared";
import { badRequest, notFound } from "../errors.js";
import type { Db } from "../db/index.js";
import {
  createCategory,
  listCategories,
  updateCategory,
} from "../db/categories.js";

export function createCategoriesRouter(db: Db): Router {
  const router = Router();

  router.get("/categories", async (req, res, next) => {
    try {
      res.json(await listCategories(db, req.user!.id));
    } catch (err) {
      next(err);
    }
  });

  router.post("/categories", async (req, res, next) => {
    try {
      const result = validateCreateCategory(req.body);
      if (!result.valid) {
        next(badRequest(result.errors.join("; "), "validation_error"));
        return;
      }
      const created = await createCategory(db, req.user!.id, req.body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.patch("/categories/:id", async (req, res, next) => {
    try {
      const updated = await updateCategory(
        db,
        req.user!.id,
        req.params.id,
        req.body as UpdateCategoryInput,
      );
      if (!updated) {
        next(notFound("category not found"));
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
