import { unwrapList } from './db-result.js';

const PAGE_SIZE = 1000; // PostgREST가 한 번에 주는 최대 행 수(supabase/config.toml의 max_rows)
const IDS_PER_QUERY = 50; // 요청 주소가 너무 길어지지 않게 나눈다

type Page<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

/** 여러 id에 딸린 행을 빠짐없이 읽는다. query는 순서가 흔들리지 않게 정렬하고 range(from, to)를 적용해야 한다. */
export async function listByIds<T>(ids: string[], query: (ids: string[], from: number, to: number) => Page<T>, errorMessage: string): Promise<T[]> {
  const rows: T[] = [];
  for (let start = 0; start < ids.length; start += IDS_PER_QUERY) {
    const chunk = ids.slice(start, start + IDS_PER_QUERY);
    for (let from = 0; ; from += PAGE_SIZE) {
      const page = unwrapList<T>(await query(chunk, from, from + PAGE_SIZE - 1), errorMessage);
      rows.push(...page);
      if (page.length < PAGE_SIZE) break;
    }
  }
  return rows;
}

/** 행을 key별로 묶는다. 각 묶음 안의 순서는 그대로다. */
export function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) {
    const group = groups.get(key(row));
    if (group) group.push(row);
    else groups.set(key(row), [row]);
  }
  return groups;
}
