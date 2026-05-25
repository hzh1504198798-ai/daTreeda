/**
 * National Bureau of Statistics (NBS) API client.
 * Wraps the 3-step data retrieval flow: catalog → indicators → data.
 *
 * New API base: https://data.stats.gov.cn/dg/website/publicrelease/web/external
 * Legacy fallback: https://data.stats.gov.cn/easyquery.htm
 */

const NBS_BASE = 'https://data.stats.gov.cn/dg/website/publicrelease/web/external';

interface NbsTreeNode {
  id: string;
  name: string;
  cid?: string;
  children?: NbsTreeNode[];
}

interface NbsIndicator {
  code: string;
  name: string;
  unit?: string;
}

interface NbsDataPoint {
  code: string;
  name: string;
  value: number | null;
  year?: string;
  region?: string;
}

/** Fetch the catalog index tree. */
export async function fetchCatalogTree(): Promise<NbsTreeNode[]> {
  const res = await fetch(`${NBS_BASE}/new/queryIndexTreeAsync`, {
    method: 'GET',
    headers: { 'Accept': 'application/json' },
  });
  if (!res.ok) throw new Error(`NBS catalog tree failed: ${res.status}`);
  const data = await res.json();
  return flattenTree(data?.data ?? data);
}

/** Fetch indicators for a given catalog ID. */
export async function fetchIndicators(cid: string): Promise<NbsIndicator[]> {
  const url = `${NBS_BASE}/new/queryIndicatorsByCid?cid=${encodeURIComponent(cid)}`;
  const res = await fetch(url, {
    headers: { 'Accept': 'application/json' },
  });
  if (!res.ok) throw new Error(`NBS indicators failed: ${res.status}`);
  const data = await res.json();
  const list = data?.data ?? data;
  if (Array.isArray(list)) return list;
  return [];
}

/** Fetch statistical data by catalog ID and time range. */
export async function fetchData(
  cid: string,
  year: string
): Promise<NbsDataPoint[]> {
  const url = `${NBS_BASE}/getEsDataByCidAndDt`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      cid,
      sj: year,
      // Request common aggregation dimensions
      groupby: ['zb', 'reg'],
      top: 100,
    }),
  });
  if (!res.ok) throw new Error(`NBS data fetch failed: ${res.status}`);
  const data = await res.json();
  const records = data?.data?.records ?? data?.records ?? [];
  return records;
}

/** Search datasets by keyword. */
export async function searchDatasets(keyword: string): Promise<NbsTreeNode[]> {
  const url = `${NBS_BASE}/external/query?keyword=${encodeURIComponent(keyword)}`;
  const res = await fetch(url, {
    headers: { 'Accept': 'application/json' },
  });
  if (!res.ok) throw new Error(`NBS search failed: ${res.status}`);
  const data = await res.json();
  return flattenTree(data?.data ?? data);
}

function flattenTree(data: unknown): NbsTreeNode[] {
  if (Array.isArray(data)) return data;
  const obj = data as Record<string, unknown>;
  if (obj?.children && Array.isArray(obj.children)) {
    return obj.children as NbsTreeNode[];
  }
  return [];
}
