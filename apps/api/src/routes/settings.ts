/**
 * Settings endpoints (TechSpec "API Endpoints"). GET returns the single owner
 * settings row; PUT upserts it. Mounted under the authenticated `/api` router.
 */

import { Router } from "express";
import { validateUpsertSettings } from "@pft/shared";
import { badRequest, notFound } from "../errors.js";
import type { Db } from "../db/index.js";
import { getSettings, upsertSettings } from "../db/settings.js";

export function createSettingsRouter(db: Db): Router {
  const router = Router();

  router.get("/settings", async (req, res, next) => {
    try {
      const settings = await getSettings(db, req.user!.id);
      if (!settings) {
        next(notFound("settings not configured"));
        return;
      }
      res.json(settings);
    } catch (err) {
      next(err);
    }
  });

  router.put("/settings", async (req, res, next) => {
    try {
      const result = validateUpsertSettings(req.body);
      if (!result.valid) {
        next(badRequest(result.errors.join("; "), "validation_error"));
        return;
      }
      const saved = await upsertSettings(db, req.user!.id, req.body);
      res.json(saved);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
