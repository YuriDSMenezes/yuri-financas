/**
 * Data access for spending categories. Supports archive via update.
 */

import type {
  Category,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "@pft/shared";
import type { Db } from "./index.js";

interface CategoryRow {
  id: string;
  user_id: string;
  name: string;
  archived: boolean;
}

function mapRow(row: CategoryRow): Category {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    archived: row.archived,
  };
}

export async function listCategories(
  db: Db,
  userId: string,
): Promise<Category[]> {
  const { rows } = await db.query<CategoryRow>(
    `select id, user_id, name, archived from public.categories
     where user_id = $1 order by name asc`,
    [userId],
  );
  return rows.map(mapRow);
}

export async function createCategory(
  db: Db,
  userId: string,
  input: CreateCategoryInput,
): Promise<Category> {
  const { rows } = await db.query<CategoryRow>(
    `insert into public.categories (user_id, name, archived)
     values ($1, $2, $3)
     returning id, user_id, name, archived`,
    [userId, input.name, input.archived ?? false],
  );
  return mapRow(rows[0]!);
}

export async function updateCategory(
  db: Db,
  userId: string,
  id: string,
  patch: UpdateCategoryInput,
): Promise<Category | null> {
  const sets: string[] = [];
  const values: unknown[] = [userId, id];
  let i = 3;
  const set = (col: string, val: unknown): void => {
    sets.push(`${col} = $${i++}`);
    values.push(val);
  };
  if (patch.name !== undefined) set("name", patch.name);
  if (patch.archived !== undefined) set("archived", patch.archived);

  if (sets.length === 0) {
    const { rows } = await db.query<CategoryRow>(
      `select id, user_id, name, archived from public.categories
       where user_id = $1 and id = $2`,
      [userId, id],
    );
    return rows[0] ? mapRow(rows[0]) : null;
  }

  const { rows } = await db.query<CategoryRow>(
    `update public.categories set ${sets.join(", ")}
     where user_id = $1 and id = $2
     returning id, user_id, name, archived`,
    values,
  );
  return rows[0] ? mapRow(rows[0]) : null;
}
