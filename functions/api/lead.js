// Cloudflare Pages Function: приймає заявки з сайту й надсилає їх у Telegram.
// Змінні середовища (Settings → Variables and Secrets): TG_BOT_TOKEN і TG_CHAT_ID.
const hits = new Map();
const LIMIT = 5, WINDOW = 10 * 60 * 1000;

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
function clip(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n); }
function escHtml(s) { return s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }

export async function onRequestPost({ request, env }) {
  let b = null;
  try { b = await request.json(); } catch (e) { b = null; }
  if (!b || typeof b !== 'object') return json({ error: 'invalid' }, 400);

  // антиспам: приховане поле та надто швидке заповнення
  if (b.website) return json({ ok: true });
  if (typeof b.t === 'number' && b.t < 3000) return json({ ok: true });

  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < WINDOW);
  if (list.length >= LIMIT) return json({ error: 'rate' }, 429);
  list.push(now); hits.set(ip, list);

  const name = clip(b.name, 60);
  const phone = clip(b.phone, 20).replace(/[^\d+]/g, '');
  const digits = phone.replace(/\D/g, '');
  if (name.length < 2 || !/^(380\d{9}|0\d{9}|\d{10,13})$/.test(digits)) return json({ error: 'invalid' }, 400);

  const fields = [
    ['Звідки', clip(b.from, 120)], ['Куди', clip(b.to, 120)], ['Послуга', clip(b.cargo, 60)],
    ['Вантажники', clip(b.transport, 60)], ['Що перевезти', clip(b.item, 200)],
    ['Поверх', clip(b.floor, 4)], ['Ліфт', clip(b.lift, 30)],
    ['Вага, кг', clip(b.weight, 10)], ['Повідомлення', clip(b.message, 1000)]
  ].filter(([, v]) => v);

  const text = [
    `<b>${escHtml(clip(b.kind, 40) || 'Заявка')} — VCD Delivery</b>`,
    `Ім’я: ${escHtml(name)}`,
    `Телефон: ${escHtml(phone)}`,
    ...fields.map(([k, v]) => `${k}: ${escHtml(v)}`)
  ].join('\n');

  const token = env.TG_BOT_TOKEN, chat = env.TG_CHAT_ID;
  if (!token || !chat) { console.error('lead: TG_BOT_TOKEN/TG_CHAT_ID not set'); return json({ error: 'not_configured' }, 503); }

  try {
    const r = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, parse_mode: 'HTML', disable_web_page_preview: true })
    });
    if (!r.ok) { console.error('lead: telegram', r.status, await r.text()); return json({ error: 'send' }, 502); }
    return json({ ok: true });
  } catch (e) {
    console.error('lead: telegram error', e);
    return json({ error: 'send' }, 502);
  }
}

export function onRequest() {
  return new Response(JSON.stringify({ error: 'method' }), { status: 405, headers: { Allow: 'POST', 'Content-Type': 'application/json' } });
}
