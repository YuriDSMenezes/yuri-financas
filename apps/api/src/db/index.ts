/**
 * Minimal database abstraction so handlers depend on a tiny `Db` contract that
 * both node-postgres (production) and PGlite (tests) satisfy. The concrete
 * production pool lives here; it is excluded from coverage as a thin adapter.
 */

import pg from "pg";

export interface QueryResult<T> {
  rows: T[];
}

export interface Db {
  query<T = Record<string, unknown>>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>>;
}

/** Production adapter backed by a node-postgres connection pool. */
export function createPool(databaseUrl: string): Db {
  const pool = new pg.Pool({ connectionString: databaseUrl });
  return {
    query: (text, params) =>
      pool.query(text, params as unknown[]) as Promise<QueryResult<never>>,
  };
}
