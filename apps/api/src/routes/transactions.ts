/**
 * Transaction CRUD endpoints (TechSpec "API Endpoints"). All routes are mounted
 * under the authenticated `/api` router, so `req.user` is always present.
 */

import { Router } from "express";
import { isCentavos, validateCreateTransaction } from "@pft/shared";
import type { UpdateTransactionInput } from "@pft/shared";
import { badRequest, notFound } from "../errors.js";
import type { Db } from "../db/index.js";
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
  updateTransaction,
} from "../db/transactions.js";

const TYPES = ["income", "expense", "investment"];

function validatePatch(body: unknown): string[] {
  const errors: string[] = [];
  if (typeof body !== "object" || body === null) return ["body must be an object"];
  const b = body as Record<string, unknown>;
  if ("type" in b && !TYPES.includes(b.type as string)) {
    errors.push("type must be income, expense, or investment");
  }
  if ("amount" in b && !isCentavos(b.amount)) {
    errors.push("amount must be a non-negative integer (centavos)");
  }
  if ("date" in b && (typeof b.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(b.date))) {
    errors.push("date must be an ISO YYYY-MM-DD string");
  }
  return errors;
}

export function createTransactionsRouter(db: Db): Router {
  const router = Router();

  router.get("/transactions", async (req, res, next) => {
    try {
      const { from, to } = req.query;
      const list = await listTransactions(
        db,
        req.user!.id,
        typeof from === "string" ? from : undefined,
        typeof to === "string" ? to : undefined,
      );
      res.json(list);
    } catch (err) {
      next(err);
    }
  });

  router.post("/transactions", async (req, res, next) => {
    try {
      const result = validateCreateTransaction(req.body);
      if (!result.valid) {
        next(badRequest(result.errors.join("; "), "validation_error"));
        return;
      }
      const created = await createTransaction(db, req.user!.id, req.body);
      res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  });

  router.patch("/transactions/:id", async (req, res, next) => {
    try {
      const errors = validatePatch(req.body);
      if (errors.length > 0) {
        next(badRequest(errors.join("; "), "validation_error"));
        return;
      }
      const updated = await updateTransaction(
        db,
        req.user!.id,
        req.params.id,
        req.body as UpdateTransactionInput,
      );
      if (!updated) {
        next(notFound("transaction not found"));
        return;
      }
      res.json(updated);
    } catch (err) {
      next(err);
    }
  });

  router.delete("/transactions/:id", async (req, res, next) => {
    try {
      const ok = await deleteTransaction(db, req.user!.id, req.params.id);
      if (!ok) {
        next(notFound("transaction not found"));
        return;
      }
      res.status(204).end();
    } catch (err) {
      next(err);
    }
  });

  return router;
}
