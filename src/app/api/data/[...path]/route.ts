import { NextRequest, NextResponse } from 'next/server';
import {
  fetchCatalogTree,
  fetchIndicators,
  fetchData,
  searchDatasets,
} from '@/data/nbs-client';

/**
 * Data proxy — forwards sandbox data requests to external APIs.
 *
 * Supported paths:
 *   GET /api/data/stats/catalog              → NBS catalog tree
 *   GET /api/data/stats/indicators?cid=xxx   → indicators for catalog
 *   GET /api/data/stats/search?keyword=xxx   → search datasets
 *   POST /api/data/stats/query               → fetch data points
 *     body: { cid, year }
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const endpoint = path.join('/');
  const searchParams = request.nextUrl.searchParams;

  try {
    if (endpoint === 'stats/catalog') {
      const tree = await fetchCatalogTree();
      return NextResponse.json({ success: true, data: tree });
    }

    if (endpoint === 'stats/indicators') {
      const cid = searchParams.get('cid');
      if (!cid) {
        return NextResponse.json(
          { success: false, error: 'Missing ?cid= parameter' },
          { status: 400 }
        );
      }
      const indicators = await fetchIndicators(cid);
      return NextResponse.json({ success: true, data: indicators });
    }

    if (endpoint === 'stats/search') {
      const keyword = searchParams.get('keyword');
      if (!keyword) {
        return NextResponse.json(
          { success: false, error: 'Missing ?keyword= parameter' },
          { status: 400 }
        );
      }
      const results = await searchDatasets(keyword);
      return NextResponse.json({ success: true, data: results });
    }

    return NextResponse.json(
      { success: false, error: `Unknown data endpoint: ${endpoint}` },
      { status: 404 }
    );
  } catch (e) {
    return NextResponse.json(
      {
        success: false,
        error: `Data fetch failed: ${e instanceof Error ? e.message : String(e)}`,
      },
      { status: 502 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const endpoint = path.join('/');

  try {
    if (endpoint === 'stats/query') {
      const body = await request.json();
      const { cid, year } = body;
      if (!cid || !year) {
        return NextResponse.json(
          { success: false, error: 'Missing cid or year in body' },
          { status: 400 }
        );
      }
      const data = await fetchData(cid, year);
      return NextResponse.json({ success: true, data });
    }

    return NextResponse.json(
      { success: false, error: `Unknown data endpoint: ${endpoint}` },
      { status: 404 }
    );
  } catch (e) {
    return NextResponse.json(
      {
        success: false,
        error: `Data fetch failed: ${e instanceof Error ? e.message : String(e)}`,
      },
      { status: 502 }
    );
  }
}
