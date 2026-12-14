import { NextResponse } from 'next/server';

const DEFAULT_VPS_ORIGIN = 'http://107.173.52.132/social/social1/mimi';
const VPS_ORIGIN = (process.env.VPS_ORIGIN || DEFAULT_VPS_ORIGIN).replace(/\/+$/, '');

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params;
    if (!path?.length || path.some((segment) => segment === '..' || segment === '.')) {
      return NextResponse.json({ error: 'Invalid file path' }, { status: 400 });
    }

    const encodedPath = path.map((segment) => encodeURIComponent(segment)).join('/');
    const targetUrl = `${VPS_ORIGIN}/uploads/${encodedPath}`;

    const res = await fetch(targetUrl, { cache: 'no-store' });
    if (!res.ok) {
      return new NextResponse(null, { status: res.status });
    }

    const headers = new Headers();
    const contentType = res.headers.get('content-type');
    if (contentType) headers.set('Content-Type', contentType);
    const cacheControl = res.headers.get('cache-control');
    if (cacheControl) headers.set('Cache-Control', cacheControl);

    return new NextResponse(res.body, {
      status: res.status,
      headers,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Failed to fetch uploaded file' },
      { status: 500 }
    );
  }
}
