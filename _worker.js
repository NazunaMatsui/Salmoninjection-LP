// テスト環境（Cloudflare Pages）用：動画の部分取得（Range → 206）に応える
// Pages の静的配信は Range を付けても 200 で全体を返すため、iPhone の Safari で動画が再生されない場合がある。
// 動画（.mp4）だけをこの Worker に通し（_routes.json で指定）、他のファイルは通常どおり配信する。
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.endsWith('.mp4')) return env.ASSETS.fetch(request);
    const asset = await env.ASSETS.fetch(new Request(url.toString(), { method: 'GET' }));
    if (!asset.ok) return asset;
    const buf = await asset.arrayBuffer();
    const size = buf.byteLength;
    const base = {
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=86400',
      'X-Robots-Tag': 'noindex, nofollow',
    };
    const range = request.headers.get('Range');
    const m = range && /^bytes=(\d*)-(\d*)$/.exec(range.trim());
    if (!m) {
      return new Response(request.method === 'HEAD' ? null : buf, { status: 200, headers: { ...base, 'Content-Length': String(size) } });
    }
    let start, end;
    if (m[1] === '') { start = Math.max(0, size - Number(m[2])); end = size - 1; }
    else { start = Number(m[1]); end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1); }
    if (start >= size || start > end) {
      return new Response(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${size}` } });
    }
    return new Response(request.method === 'HEAD' ? null : buf.slice(start, end + 1), {
      status: 206,
      headers: { ...base, 'Content-Range': `bytes ${start}-${end}/${size}`, 'Content-Length': String(end - start + 1) },
    });
  },
};
