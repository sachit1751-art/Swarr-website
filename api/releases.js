const REPO = 'prxshxnt-dev/Swarr';

let lastGoodPayload = null;

function ghHeaders() {
  const headers = {
    'User-Agent': 'Swarr-Web/1.0 (+https://github.com/prxshxnt-dev/Swarr)',
    Accept: 'application/vnd.github+json',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }
  return headers;
}

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

async function fetchLatestCommitFallback(branch = 'main') {
  try {
    const atomRes = await fetch(`https://github.com/${REPO}/commits/${encodeURIComponent(branch)}.atom`, {
      cache: 'no-store',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SwarrWeb/1.0)' },
    });
    if (!atomRes.ok) return null;
    const xml = await atomRes.text();
    const entryMatch = xml.match(/<entry>([\s\S]*?)<\/entry>/);
    if (!entryMatch) return null;
    const entry = entryMatch[1];
    const title = decodeXmlEntities((entry.match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1]);
    const updated = ((entry.match(/<updated>([\s\S]*?)<\/updated>/) || [])[1] || '').trim();
    const href = ((entry.match(/<link[^>]*href="([^"]+)"/) || [])[1] || '').trim();
    if (!title) return null;
    return { message: title, date: updated || null, url: href || `https://github.com/${REPO}/commits` };
  } catch {
    return null;
  }
}

async function fetchAtomAndHtmlFallback() {
  const relRes = await fetch(`https://github.com/${REPO}/releases`, {
    cache: 'no-store',
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SwarrWeb/1.0)' },
  });
  if (!relRes.ok) throw new Error(`GitHub releases HTML ${relRes.status}`);
  const html = await relRes.text();

  const tagMatches = [...html.matchAll(/href="\/prxshxnt-dev\/Swarr\/releases\/tag\/([^"]+)"/g)];
  const seen = new Set();
  const tags = [];
  for (const m of tagMatches) {
    const tag = decodeURIComponent(m[1]);
    if (!seen.has(tag)) {
      seen.add(tag);
      tags.push(tag);
    }
    if (tags.length >= 8) break;
  }

  const releases = await Promise.all(
    tags.map(async (tag) => {
      const tagUrl = `https://github.com/${REPO}/releases/tag/${encodeURIComponent(tag)}`;
      const assetsUrl = `https://github.com/${REPO}/releases/expanded_assets/${encodeURIComponent(tag)}`;
      const [pageHtml, assetsHtml] = await Promise.all([
        fetch(tagUrl, { cache: 'no-store', headers: { 'User-Agent': 'Mozilla/5.0' } }).then((r) => (r.ok ? r.text() : '')).catch(() => ''),
        fetch(assetsUrl, { cache: 'no-store', headers: { 'User-Agent': 'Mozilla/5.0' } }).then((r) => (r.ok ? r.text() : '')).catch(() => ''),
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
        body = lis.length ? lis.join('\n') : bodyMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      }

      const assets = [];
      const linkRe = /href="(\/prxshxnt-dev\/Swarr\/releases\/download\/[^"]+)"/g;
      for (const lm of assetsHtml.matchAll(linkRe)) {
        const assetPath = lm[1];
        const fileName = decodeURIComponent(assetPath.split('/').pop() || '');
        if (!fileName || assets.some((a) => a.name === fileName)) continue;
        assets.push({
          name: fileName,
          size: 0,
          download_count: 0,
          browser_download_url: `https://github.com${assetPath}`,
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

  return releases;
}

async function fetchRepoHtmlStarsFallback() {
  try {
    const res = await fetch(`https://github.com/${REPO}`, {
      cache: 'no-store',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SwarrWeb/1.0)' },
    });
    if (!res.ok) return null;
    const html = await res.text();
    const m = html.match(/id="repo-stars-counter-star"[^>]*title="([0-9,]+)"/i) ||
      html.match(/aria-label="(\d+)\s+users?\s+starred this repository"/i);
    return m ? Number(String(m[1]).replace(/,/g, '')) : null;
  } catch {
    return null;
  }
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.setHeader('Pragma', 'no-cache');

  try {
    const [relRes, repoRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${REPO}/releases?per_page=15`, { cache: 'no-store', headers: ghHeaders() }),
      fetch(`https://api.github.com/repos/${REPO}`, { cache: 'no-store', headers: ghHeaders() }),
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
    let repo = null;
    if (repoRes.ok) {
      const repoData = await repoRes.json();
      if (typeof repoData?.stargazers_count === 'number') {
        stargazers_count = repoData.stargazers_count;
      }
      repo = {
        description: repoData?.description || null,
        pushed_at: repoData?.pushed_at || null,
        updated_at: repoData?.updated_at || null,
        default_branch: repoData?.default_branch || 'main',
        forks_count: typeof repoData?.forks_count === 'number' ? repoData.forks_count : 0,
        open_issues_count: typeof repoData?.open_issues_count === 'number' ? repoData.open_issues_count : 0,
      };
    } else {
      stargazers_count = await fetchRepoHtmlStarsFallback();
    }

    const branch = repo?.default_branch || 'main';
    const latest_commit = await fetchLatestCommitFallback(branch);

    const payload = {
      releases,
      stargazers_count,
      repo,
      latest_commit,
      source,
      fetched_at: new Date().toISOString(),
    };
    lastGoodPayload = payload;
    return res.status(200).json(payload);
  } catch (err) {
    if (lastGoodPayload) {
      return res.status(200).json({ ...lastGoodPayload, source: 'stale-fallback' });
    }
    return res.status(502).json({ error: 'Unable to fetch GitHub releases', detail: String(err?.message || err) });
  }
}
