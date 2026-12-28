// 3D Forge Meshy proxy: a Cloudflare Worker that holds your Meshy key so the web page never sees it.
// Secrets to set in Cloudflare: MESHY_API_KEY (your msy_ key) and PROXY_PASSCODE (any long password).
// Optional variable: ALLOWED_ORIGINS (comma separated), default https://jasongroce.com,https://www.jasongroce.com
export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || 'https://jasongroce.com,https://www.jasongroce.com').split(',').map((s) => s.trim());
    const cors = {
      'Access-Control-Allow-Origin': allowed.includes(origin) ? origin : allowed[0],
      'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,X-Proxy-Key',
      'Access-Control-Expose-Headers': 'Retry-After',
      'Vary': 'Origin',
    };
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!env.PROXY_PASSCODE || request.headers.get('X-Proxy-Key') !== env.PROXY_PASSCODE) {
      return new Response(JSON.stringify({ message: 'Wrong passcode' }), { status: 401, headers: { ...cors, 'Content-Type': 'application/json' } });
    }
    const url = new URL(request.url);

    // Model files: only Meshy's own file hosts are fetched.
    if (url.pathname === '/asset') {
      let target;
      try { target = new URL(url.searchParams.get('u') || ''); } catch { return new Response('Bad address', { status: 400, headers: cors }); }
      if (target.protocol !== 'https:' || !(target.hostname === 'meshy.ai' || target.hostname.endsWith('.meshy.ai'))) return new Response('Not a Meshy file', { status: 400, headers: cors });
      const r = await fetch(target.toString());
      return new Response(r.body, { status: r.status, headers: { ...cors, 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } });
    }

    if (!url.pathname.startsWith('/openapi/')) return new Response('Not found', { status: 404, headers: cors });
    const upstream = await fetch('https://api.meshy.ai' + url.pathname + url.search, {
      method: request.method,
      headers: { Authorization: `Bearer ${env.MESHY_API_KEY}`, 'Content-Type': 'application/json' },
      body: ['POST', 'PUT', 'PATCH'].includes(request.method) ? await request.text() : undefined,
    });
    const headers = { ...cors, 'Content-Type': upstream.headers.get('Content-Type') || 'application/json' };
    const ra = upstream.headers.get('Retry-After'); if (ra) headers['Retry-After'] = ra;
    return new Response(upstream.body, { status: upstream.status, headers });
  },
};
