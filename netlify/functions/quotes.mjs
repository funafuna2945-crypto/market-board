// 騰落率取得用（Yahoo Finance のチャートAPIを中継）
// 呼び出し: /.netlify/functions/quotes?t=^N225,^GSPC,USDJPY=X
export default async (req) => {
  const url = new URL(req.url);
  const tickers = (url.searchParams.get('t') || '')
    .split(',').map(s => s.trim()).filter(Boolean).slice(0, 60);
  const one = async (t) => {
    try {
      const r = await fetch(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(t)}?range=1d&interval=5m`,
        { headers: { 'User-Agent': 'Mozilla/5.0' } }
      );
      if (!r.ok) return [t, null];
      const j = await r.json();
      const m = j?.chart?.result?.[0]?.meta;
      const price = m?.regularMarketPrice;
      const prev = m?.chartPreviousClose ?? m?.previousClose;
      if (price == null || !prev) return [t, null];
      return [t, { price, prev, chg: (price / prev - 1) * 100, time: m.regularMarketTime }];
    } catch { return [t, null]; }
  };
  const out = Object.fromEntries(await Promise.all(tickers.map(one)));
  return new Response(JSON.stringify(out), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'public, max-age=60',
      'access-control-allow-origin': '*'
    }
  });
};
