/**
 * Investment-balance CRUD endpoints (TechSpec "API Endpoints"). Mounted under
 * the authenticated `/api` router.
 */

import { Router } from "express";
import { validateCreateInvestmentBalance } from "@pft/shared";
import type { UpdateInvestmentBalanceInput } from "@pft/shared";
import { badRequest, notFound } from "../errors.js";
import type { Db } from "../db/index.js";
import {
  createInvestmentBalance,
  deleteInvestmentBalance,
  listInvestmentBalances,
  updateInvestmentBalance,
} from "../db/investments.js";

export function createInvestmentsRouter(db: Db): Router {
  const router = Router();

  router.get("/investments", async (req, res, next) => {
    try {
      res.json(await listInvestmentBalances(db, req.user!.id));
    } catch (err) {
      next(err);
    }
  });

  router.post("/investments", async (req, res, next) => {
    try {
      const result = validateCreateInvestmentBalance(req.body);
      if (!result.valid) {
        next(badRequest(result.errors.join("; "), "validation_error"));
        return;
      }
      const created = await createInvestmentBalance(db, req.user!.id, req.body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.patch("/investments/:id", async (req, res, next) => {
    try {
      const updated = await updateInvestmentBalance(
        db,
        req.user!.id,
        req.params.id,
        req.body as UpdateInvestmentBalanceInput,
      );
      if (!updated) {
        next(notFound("investment balance not found"));
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.delete("/investments/:id", async (req, res, next) => {
    try {
      const ok = await deleteInvestmentBalance(db, req.user!.id, req.params.id);
      if (!ok) {
        next(notFound("investment balance not found"));
        return;
      }
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
