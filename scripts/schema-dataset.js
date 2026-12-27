/**
 * schema.org Dataset JSON-LD and crawlable page HTML.
 * Node-only (used by build-site). Not a browser module.
 */
import { licenseUse, licenseUseSummary } from '../js/license-use.js';
import { AUTHOR } from '../js/config.js';

export function personJsonLd() {
  const home = AUTHOR.links.find((link) => link.id === 'github') || AUTHOR.links[0];
  return {
    '@type': 'Person',
    name: AUTHOR.name,
    url: home.href,
    sameAs: AUTHOR.links.map((link) => link.href),
  };
}

export function datasetJsonLd(d, pageUrl) {
  const graph = {
    '@context': 'https://schema.org',
    '@type': 'Dataset',
    name: d.title,
    description: d.description,
    url: pageUrl,
    identifier: d.id,
    creator: { '@type': 'Organization', name: d.source },
    temporalCoverage: `${d.coverageStart}/${d.coverageEnd}`,
    sameAs: d.landingPage || d.url,
  };
  if (d.licenseUrl) graph.license = d.licenseUrl;
  if (typeof d.isAccessibleForFree === 'boolean') graph.isAccessibleForFree = d.isAccessibleForFree;
  if (d.keywords) graph.keywords = d.keywords;
  else graph.keywords = [d.domain, d.region, d.sourceType].filter(Boolean);
  const downloads = (d.resources || []).filter((r) => r.kind === 'download');
  if (downloads.length) {
    graph.distribution = downloads.map((r) => ({
      '@type': 'DataDownload',
      encodingFormat: r.format,
      contentUrl: r.url,
    }));
  }
  return graph;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function datasetPageHtml(d, { pageUrl, appUrl, jsonLd }) {
  const use = licenseUse(d);
  const resources = (d.resources || []).filter((r) => r.kind === 'download' || r.kind === 'api');
  const source = d.landingPage || d.url;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(d.title)} — Dataset Atlas</title>
<meta name="description" content="${esc(String(d.description ?? '').slice(0, 240))}" />
<meta name="theme-color" content="#f3f7fa" />
<meta property="og:title" content="${esc(d.title)}" />
<meta property="og:description" content="${esc(String(d.description ?? '').slice(0, 240))}" />
<meta property="og:type" content="article" />
<meta property="og:url" content="${esc(pageUrl)}" />
<meta name="twitter:card" content="summary" />
<meta name="twitter:title" content="${esc(d.title)}" />
<meta name="twitter:description" content="${esc(String(d.description ?? '').slice(0, 240))}" />
<link rel="canonical" href="${esc(pageUrl)}" />
<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
<style>
  body { font-family: Georgia, serif; max-width: 42rem; margin: 2rem auto; padding: 0 1rem; line-height: 1.5; color: #122; }
  a { color: #0e7490; } .meta { color: #445; font-size: 0.95rem; }
  .note { background: #f3f7fa; padding: 0.75rem 1rem; border-radius: 8px; }
</style>
</head>
<body>
<main>
<p><a href="${esc(appUrl)}#ds=${esc(d.id)}">The Dataset Atlas</a> · curated entry</p>
<h1>${esc(d.title)}</h1>
<p>${esc(d.description)}</p>
<p class="meta">
  Source: ${esc(d.source)} · Domain: ${esc(d.domain)} · Region: ${esc(d.region)}<br>
  Coverage: ${d.coverageStart}–${d.coverageEnd} · Grain: ${esc(d.granularity || 'country')}${d.freshnessYear && d.freshnessYear !== d.coverageEnd ? ` · Reviewed ${d.freshnessYear} (editorial year, not the link check)` : ''}<br>
  ${typeof d.isAccessibleForFree === 'boolean' ? `Access cost: ${d.isAccessibleForFree ? 'Free' : 'Paid'}<br>` : ''}
  License: ${d.licenseUrl ? `<a href="${esc(d.licenseUrl)}">${esc(d.license)}</a>` : esc(d.license)} · ${esc(licenseUseSummary(use))}<br>
  ${d.verified ? `Link checked ${esc(d.verified)} (URL reachability, not content quality).` : 'Link check not recorded.'}
</p>
<p><a href="${esc(source)}">Source page</a>${resources.map((r) => ` · <a href="${esc(r.url)}">${r.kind === 'api' ? 'API' : 'File'}: ${esc(r.label || r.format)}</a>`).join('')} · <a href="${esc(appUrl)}#ds=${esc(d.id)}">Open in the atlas</a></p>
<p class="note">${esc(use.note)} A successful link check is not a guarantee that the file matches this description.</p>
</main>
</body>
</html>
`;
}

export function catalogJsonLd(siteUrl, count) {
  return {
    '@context': 'https://schema.org',
    '@type': 'DataCatalog',
    name: 'The Dataset Atlas',
    url: siteUrl,
    description: 'A curated, map-first catalog of public-interest datasets with verified access and join evidence.',
    numberOfItems: count,
    license: 'https://www.apache.org/licenses/LICENSE-2.0',
    creator: personJsonLd(),
  };
}
