import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const build = new URL('../build/', import.meta.url);
const html = readFileSync(new URL('index.html', build), 'utf8');
const head = html.split('</head>')[0];
const metadata = Object.fromEntries(
  [...head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g)].map(
    ([, key, value]) => [key, value]
  )
);

test('mobile browsers get the dark sky color and edge-to-edge viewport on first paint', () => {
  assert.match(metadata.viewport, /viewport-fit=cover/);
  assert.equal(metadata['color-scheme'], 'dark');
  assert.equal(metadata['theme-color'], '#02050a');
  assert.equal(head.match(/--sky:\s*(#[\da-f]{6})/)[1], metadata['theme-color']);
});

test('search engines and social cards share a canonical homepage and profile links', () => {
  const canonical = 'https://jerbot.games/';
  const sitemap = readFileSync(new URL('sitemap.xml', build), 'utf8');
  assert.ok(sitemap.includes(`<loc>${canonical}</loc>`));
  assert.ok(head.includes(`<link rel="canonical" href="${canonical}"`));
  assert.equal(metadata['og:url'], canonical);
  assert.equal(metadata['og:type'], 'website');
  assert.match(metadata.description, /jerbot/);

  const site = JSON.parse(
    head.match(/<script type="application\/ld\+json"[^>]*>(.+?)<\/script>/s)[1]
  );
  assert.equal(site['@type'], 'WebSite');
  assert.equal(site.url, canonical);
  assert.equal(site.name, metadata['og:site_name']);
  const links = [...html.matchAll(/<a href="([^"]+)"/g)].map(([, href]) => href);
  assert.deepEqual(site.author.sameAs, links);
});

test('the large social cards reference the shipped eclipse image at its actual size', () => {
  assert.equal(metadata['twitter:card'], 'summary_large_image');
  for (const key of ['title', 'description', 'image', 'image:alt']) {
    assert.ok(metadata[`og:${key}`]);
    assert.equal(metadata[`twitter:${key}`], metadata[`og:${key}`]);
  }
  assert.equal(metadata['og:title'], head.match(/<title>(.+?)<\/title>/)[1]);
  assert.equal(metadata['og:description'], metadata.description);
  assert.equal(metadata['og:image'], 'https://jerbot.games/jerbot-eclipse.png');
  assert.equal(metadata['og:image:type'], 'image/png');
  const png = readFileSync(new URL('jerbot-eclipse.png', build));
  assert.equal(png.toString('ascii', 1, 4), 'PNG');
  assert.equal(png.readUInt32BE(16), Number(metadata['og:image:width']));
  assert.equal(png.readUInt32BE(20), Number(metadata['og:image:height']));
});

test('the built page ships named links, SVG icons and their styles before JavaScript runs', () => {
  const links = [...html.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)].map(([link]) => link);
  assert.equal(links.length, 3);
  for (const [name, url] of Object.entries({
    Discord: 'https://discord.com/users/181124824435916800',
    Twitch: 'https://twitch.tv/jerbot',
    Steam: 'https://steamcommunity.com/profiles/76561198042875546/'
  })) {
    const link = links.find((link) => link.includes(`aria-label="${name}"`));
    assert.ok(link?.includes(`href="${url}"`));
    assert.match(link, /--icon:.*data:image\/svg\+xml/);
  }
  assert.match(html, /<style>[\s\S]*mask:\s*var\(--icon\)[\s\S]*<\/style>/);
});
