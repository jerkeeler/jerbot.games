import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const html = readFileSync(new URL('../build/index.html', import.meta.url), 'utf8');

test('mobile browsers get the dark sky color and edge-to-edge viewport on first paint', () => {
  assert.match(html, /<meta name="viewport" content="[^"]*viewport-fit=cover/);
  assert.match(html, /<meta name="color-scheme" content="dark"/);
  const [, color] = html.match(/<meta name="theme-color" content="(#[\da-f]{6})"/);
  assert.equal(color, '#02050a');
  assert.equal(html.match(/--sky:\s*(#[\da-f]{6})/)[1], color);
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
