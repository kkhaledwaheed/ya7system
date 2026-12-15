import { NextResponse } from 'next/server';

const DEFAULT_VPS_ORIGIN = 'http://107.173.52.132/social/social1/mimi';
const VPS_ORIGIN = (process.env.VPS_ORIGIN || DEFAULT_VPS_ORIGIN).replace(/\/+$/, '');
const VPS_API_URL = process.env.VPS_API_URL || `${VPS_ORIGIN}/api.php`;

const LEGACY_UPLOAD_PREFIXES = [
  'https://phpcolour.com/social/social1/mimi/uploads/',
  'http://phpcolour.com/social/social1/mimi/uploads/',
  `${VPS_ORIGIN}/uploads/`,
];

function rewriteUploadUrl(value: string): string {
  for (const prefix of LEGACY_UPLOAD_PREFIXES) {
    if (value.startsWith(prefix)) {
      return `/api/uploads/${value.slice(prefix.length)}`;
    }
  }
  return value;
}

function rewritePayloadUrls(payload: unknown): unknown {
  if (typeof payload === 'string') {
    return rewriteUploadUrl(payload);
  }
  if (Array.isArray(payload)) {
    return payload.map(rewritePayloadUrls);
  }
  if (payload && typeof payload === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(payload)) {
      out[key] = rewritePayloadUrls(val);
    }
    return out;
  }
  return payload;
}

function buildTargetUrl(request: Request): string {
  const { search } = new URL(request.url);
  return `${VPS_API_URL}${search}`;
}

async function forwardUpstreamResponse(res: Response) {
  const rawText = await res.text();
  let parsed: unknown = null;

  try {
    parsed = JSON.parse(rawText);
  } catch {
    // Non-JSON response from upstream
  }

  if (parsed !== null) {
    return NextResponse.json(rewritePayloadUrls(parsed), { status: res.status });
  }

  if (!res.ok) {
    return NextResponse.json(
      { error: rawText || 'Upstream request failed' },
      { status: res.status }
    );
  }

  return new NextResponse(rawText, {
    status: res.status,
    headers: { 'Content-Type': res.headers.get('content-type') || 'text/plain; charset=utf-8' },
  });
}

export async function GET(request: Request) {
  try {
    const res = await fetch(buildTargetUrl(request), {
      method: 'GET',
      cache: 'no-store',
    });
    return await forwardUpstreamResponse(res);
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get('content-type');
    const authorization = request.headers.get('authorization');
    const bodyBuffer = await request.arrayBuffer();

    const headers: Record<string, string> = {};
    if (contentType) {
      headers['Content-Type'] = contentType;
    }
    if (authorization) {
      headers['Authorization'] = authorization;
    }

    const res = await fetch(buildTargetUrl(request), {
      method: 'POST',
      headers,
      body: bodyBuffer.byteLength > 0 ? bodyBuffer : undefined,
      cache: 'no-store',
    });

    return await forwardUpstreamResponse(res);
  } catch (error: any) {
    return NextResponse.json(
      { error: error?.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
