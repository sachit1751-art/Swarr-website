const USER = 'prxshxnt-dev';

let lastGoodContributions = null;

function parseGitHubContributionsHtml(html) {
  const tipMap = new Map();
  const tipRe = /<tool-tip[^>]*for="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  for (const m of html.matchAll(tipRe)) {
    tipMap.set(m[1], m[2].replace(/<[^>]+>/g, '').trim());
  }

  const days = [];
  const tdRe = /<td\b[^>]*\bclass="[^"]*ContributionCalendar-day[^"]*"[^>]*>/g;
  for (const m of html.matchAll(tdRe)) {
    const tag = m[0];
    const dateMatch = tag.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/);
    const levelMatch = tag.match(/\bdata-level="(\d+)"/);
    const idMatch = tag.match(/\bid="([^"]+)"/);
    if (!dateMatch || !levelMatch) continue;

    const date = dateMatch[1];
    const level = Number(levelMatch[1]) || 0;
    const tip = idMatch ? tipMap.get(idMatch[1]) || '' : '';
    const countMatch = tip.match(/^(\d+)\s+contribution/i);
    const count = countMatch ? Number(countMatch[1]) : 0;

    days.push({ date, count, level });
  }

  days.sort((a, b) => a.date.localeCompare(b.date));
  const lastYear = days.reduce((sum, d) => sum + d.count, 0);
  return { total: { lastYear }, contributions: days };
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');

  try {
    const ghRes = await fetch(`https://github.com/users/${USER}/contributions`, {
      cache: 'no-store',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; SwarrWeb/1.0)',
        Accept: 'text/html',
      },
    });

    if (ghRes.ok) {
      const html = await ghRes.text();
      const parsed = parseGitHubContributionsHtml(html);
      if (parsed.contributions.length >= 300) {
        const payload = { ...parsed, source: 'github', fetched_at: new Date().toISOString() };
        lastGoodContributions = payload;
        return res.status(200).json(payload);
      }
    }

    const fallbackRes = await fetch(`https://github-contributions-api.jogruber.de/v4/${USER}?y=last`, {
      cache: 'no-store',
    });
    if (fallbackRes.ok) {
      const data = await fallbackRes.json();
      if (data && Array.isArray(data.contributions) && data.contributions.length) {
        const payload = { ...data, source: 'jogruber', fetched_at: new Date().toISOString() };
        lastGoodContributions = payload;
        return res.status(200).json(payload);
      }
    }

    if (lastGoodContributions) {
      return res.status(200).json({ ...lastGoodContributions, source: 'stale-fallback' });
    }
    return res.status(502).json({ error: 'Unable to load GitHub contributions' });
  } catch (err) {
    if (lastGoodContributions) {
      return res.status(200).json({ ...lastGoodContributions, source: 'stale-fallback' });
    }
    return res.status(502).json({ error: 'Contributions fetch failed', detail: String(err?.message || err) });
  }
}
