const REPO = 'prxshxnt-dev/Swarr';

function ghHeaders() {
  const headers = {
    'User-Agent': 'Swarr-Web/1.0 (+https://github.com/prxshxnt-dev/Swarr)',
    'Accept': 'application/vnd.github+json',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

async function fetchAtomAndHtmlFallback() {
  const relRes = await fetch(`https://github.com/${REPO}/releases`, {
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SwarrWeb/1.0)' },
  });
  if (!relRes.ok) throw new Error(`GitHub releases HTML ${relRes.status}`);
  const html = await relRes.text();

  const tagMatches = [...html.matchAll(/href="\/prxshxnt-dev\/Swarr\/releases\/tag\/([^"]+)"/g)];
  const seen = new Set();
  const tags = [];
  for (const m of tagMatches) {
    const tag = m[1];
    if (!seen.has(tag)) {
      seen.add(tag);
      tags.push(tag);
    }
    if (tags.length >= 6) break;
  }

  const releases = await Promise.all(
    tags.map(async (tag) => {
      const tagUrl = `https://github.com/${REPO}/releases/tag/${encodeURIComponent(tag)}`;
      const assetsUrl = `https://github.com/${REPO}/releases/expanded_assets/${encodeURIComponent(tag)}`;
      const [pageHtml, assetsHtml] = await Promise.all([
        fetch(tagUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } }).then((r) => (r.ok ? r.text() : '')).catch(() => ''),
        fetch(assetsUrl, { headers: { 'User-Agent': 'Mozilla/5.0' } }).then((r) => (r.ok ? r.text() : '')).catch(() => ''),
      ]);

      const titleMatch = pageHtml.match(/<h1[^>]*class="[^"]*d-inline[^"]*"[^>]*>([\s\S]*?)<\/h1>/);
      const name = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : tag;
      const timeMatch = pageHtml.match(/<relative-time[^>]*datetime="([^"]+)"/);
      const published_at = timeMatch ? timeMatch[1] : new Date().toISOString();

      const bodyMatch = pageHtml.match(/<div[^>]*data-pjax[^>]*class="[^"]*markdown-body[^"]*"[^>]*>([\s\S]*?)<\/div>/);
      let body = '';
      if (bodyMatch) {
        const lis = [...bodyMatch[1].matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) =>
          '- ' + m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
        );
        body = lis.join('\n');
      }

      const assets = [];
      const linkRe = /href="(\/prxshxnt-dev\/Swarr\/releases\/download\/[^"]+)"/g;
      for (const lm of assetsHtml.matchAll(linkRe)) {
        const path = lm[1];
        const fileName = decodeURIComponent(path.split('/').pop() || '');
        if (!fileName || assets.some((a) => a.name === fileName)) continue;
        assets.push({
          name: fileName,
          size: 0,
          download_count: 0,
          browser_download_url: `https://github.com${path}`,
        });
      }

      return {
        tag_name: tag,
        name: name || tag,
        published_at,
        html_url: tagUrl,
        draft: false,
        prerelease: /alpha|beta|rc|pre/i.test(tag),
        body,
        assets,
      };
    })
  );

  return releases.filter((r) => !r.prerelease && r.assets.length > 0);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'public, s-maxage=120, stale-while-revalidate=600');

  try {
    const [relRes, repoRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${REPO}/releases?per_page=15`, { headers: ghHeaders() }),
      fetch(`https://api.github.com/repos/${REPO}`, { headers: ghHeaders() }),
    ]);

    let releases = null;
    let source = 'github-api';
    if (relRes.ok) {
      const list = await relRes.json();
      if (Array.isArray(list)) {
        releases = list;
      }
    }

    if (!releases) {
      releases = await fetchAtomAndHtmlFallback();
      source = 'github-web';
    }

    let stargazers_count = null;
    if (repoRes.ok) {
      const repoData = await repoRes.json();
      if (typeof repoData?.stargazers_count === 'number') {
        stargazers_count = repoData.stargazers_count;
      }
    }

    return res.status(200).json({ releases, stargazers_count, source });
  } catch (err) {
    return res.status(502).json({ error: 'Unable to fetch GitHub releases', detail: String(err?.message || err) });
  }
}
