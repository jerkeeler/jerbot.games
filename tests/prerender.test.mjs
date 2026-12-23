import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

test('the built page ships named links, SVG icons and their styles before JavaScript runs', () => {
  const html = readFileSync(new URL('../build/index.html', import.meta.url), 'utf8');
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
