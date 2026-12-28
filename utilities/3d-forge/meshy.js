// Optional Meshy engine: calls Meshy's API directly with your key, or through your own proxy.
const API = 'https://api.meshy.ai';

export class Meshy {
  constructor(cfg) { this.cfg = cfg || {}; }
  get ready() { return !!(this.cfg.meshyKey || (this.cfg.meshyProxy && this.cfg.meshyPass)); }
  get viaProxy() { return !!(this.cfg.meshyProxy && this.cfg.meshyPass); }

  base() { return this.viaProxy ? this.cfg.meshyProxy.replace(/\/+$/, '') : API; }
  headers(json = true) {
    const h = {};
    if (json) h['Content-Type'] = 'application/json';
    if (this.viaProxy) h['X-Proxy-Key'] = this.cfg.meshyPass;
    else h.Authorization = `Bearer ${this.cfg.meshyKey}`;
    return h;
  }

  async call(method, path, body) {
    let res;
    try {
      res = await fetch(this.base() + path, { method, headers: this.headers(!!body), body: body ? JSON.stringify(body) : undefined });
    } catch (e) {
      const err = new Error(this.viaProxy
        ? 'Could not reach your Meshy proxy. Check its address in Settings.'
        : 'Your browser could not reach Meshy. Meshy may block calls from web pages; the proxy in Settings fixes that.');
      err.network = true; throw err;
    }
    const text = await res.text();
    let data = null;
    try { data = text ? JSON.parse(text) : null; } catch { data = { message: text }; }
    if (!res.ok) {
      const msg = (data && (data.message || data.error?.message || data.task_error?.message)) || `Meshy answered ${res.status}`;
      const err = new Error(res.status === 401 ? 'Meshy did not accept the key.' : res.status === 402 ? 'Not enough Meshy credits.' : msg);
      err.status = res.status; err.retryAfter = Number(res.headers.get('Retry-After')) || 0; throw err;
    }
    return { data, retryAfter: Number(res.headers.get('Retry-After')) || 0 };
  }

  balance() { return this.call('GET', '/openapi/v2/balance').then((r) => r.data); }

  /** Start a task. Returns its id. */
  async create(kind, body) {
    const path = { text: '/openapi/v2/text-to-3d', image: '/openapi/v2/image-to-3d', multi: '/openapi/v2/multi-image-to-3d' }[kind];
    const { data } = await this.call('POST', path, body);
    return data.result || data.id;
  }

  async task(id) {
    const { data, retryAfter } = await this.call('GET', `/openapi/v2/tasks/${encodeURIComponent(id)}`);
    return { task: data, wait: retryAfter || 5 };
  }

  /** Poll until done. onUpdate(task) each time. */
  async waitFor(id, onUpdate, signal) {
    for (;;) {
      if (signal?.aborted) throw new Error('Stopped');
      const { task, wait } = await this.task(id);
      onUpdate?.(task);
      if (['SUCCEEDED', 'FAILED', 'CANCELED'].includes(task.status)) return task;
      await new Promise((r) => setTimeout(r, Math.min(Math.max(wait, 3), 15) * 1000));
    }
  }

  /** Where to fetch a GLB from, and which headers to send. */
  assetRequest(url) {
    if (this.viaProxy) return { url: `${this.base()}/asset?u=${encodeURIComponent(url)}`, headers: { 'X-Proxy-Key': this.cfg.meshyPass } };
    return { url, headers: {} };
  }

  static estimate(model, texture, pbr) {
    const mesh = { latest: 20, 'meshy-6-lite': 5, 'meshy-t3-preview': 10 }[model] ?? 20;
    const tex = texture ? 10 : 0;
    return mesh + tex + (pbr ? 0 : 0);
  }
}
