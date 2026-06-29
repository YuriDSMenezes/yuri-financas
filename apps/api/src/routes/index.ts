/**
 * Mount point for authenticated `/api` resource routers. Resource endpoints
 * (transactions, recurring, dashboard, …) register here in later tasks. For now
 * it exposes `/api/me`, which echoes the authenticated user.
 */

import { Router } from "express";
import { unauthorized } from "../errors.js";
import type { Db } from "../db/index.js";
import { createTransactionsRouter } from "./transactions.js";
import { createCategoriesRouter } from "./categories.js";
import { createRecurringRouter } from "./recurring.js";
import { createInvestmentsRouter } from "./investments.js";
import { createSettingsRouter } from "./settings.js";
import { createDashboardRouter } from "./dashboard.js";

export interface ApiRouterDeps {
  db?: Db;
}

export function createApiRouter(deps: ApiRouterDeps = {}): Router {
  const router = Router();

  router.get("/me", (req, res, next) => {
    if (!req.user) {
      next(unauthorized());
      return;
    }
    res.json({ user: req.user });
  });

  if (deps.db) {
    router.use(createTransactionsRouter(deps.db));
    router.use(createCategoriesRouter(deps.db));
    router.use(createRecurringRouter(deps.db));
    router.use(createInvestmentsRouter(deps.db));
    router.use(createSettingsRouter(deps.db));
    router.use(createDashboardRouter(deps.db));
  }

  return router;
}
