/**
 * Recurring-rule CRUD endpoints (TechSpec "API Endpoints"). Mounted under the
 * authenticated `/api` router. Pausing is a PATCH with `active=false`.
 */

import { Router } from "express";
import { isCentavos, validateCreateRecurringRule } from "@pft/shared";
import type { UpdateRecurringRuleInput } from "@pft/shared";
import { badRequest, notFound } from "../errors.js";
import type { Db } from "../db/index.js";
import {
  createRecurringRule,
  deleteRecurringRule,
  listRecurringRules,
  updateRecurringRule,
} from "../db/recurring.js";

function validatePatch(body: unknown): string[] {
  const errors: string[] = [];
  if (typeof body !== "object" || body === null) return ["body must be an object"];
  const b = body as Record<string, unknown>;
  if ("amount" in b && !isCentavos(b.amount)) {
    errors.push("amount must be a non-negative integer (centavos)");
  }
  if ("active" in b && typeof b.active !== "boolean") {
    errors.push("active must be a boolean");
  }
  if (
    "dayOfMonth" in b &&
    (typeof b.dayOfMonth !== "number" ||
      !Number.isInteger(b.dayOfMonth) ||
      b.dayOfMonth < 1 ||
      b.dayOfMonth > 31)
  ) {
    errors.push("dayOfMonth must be an integer between 1 and 31");
  }
  return errors;
}

export function createRecurringRouter(db: Db): Router {
  const router = Router();

  router.get("/recurring", async (req, res, next) => {
    try {
      res.json(await listRecurringRules(db, req.user!.id));
    } catch (err) {
      next(err);
    }
  });

  router.post("/recurring", async (req, res, next) => {
    try {
      const result = validateCreateRecurringRule(req.body);
      if (!result.valid) {
        next(badRequest(result.errors.join("; "), "validation_error"));
        return;
      }
      const created = await createRecurringRule(db, req.user!.id, req.body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.patch("/recurring/:id", async (req, res, next) => {
    try {
      const errors = validatePatch(req.body);
      if (errors.length > 0) {
        next(badRequest(errors.join("; "), "validation_error"));
        return;
      }
      const updated = await updateRecurringRule(
        db,
        req.user!.id,
        req.params.id,
        req.body as UpdateRecurringRuleInput,
      );
      if (!updated) {
        next(notFound("recurring rule not found"));
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.delete("/recurring/:id", async (req, res, next) => {
    try {
      const ok = await deleteRecurringRule(db, req.user!.id, req.params.id);
      if (!ok) {
        next(notFound("recurring rule not found"));
        return;
      }
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
