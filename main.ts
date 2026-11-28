// A working makefun-x-reposts-02 entry (Node 22, standard library only): it copies POSTS.json from the repository root
// to /output/POSTS.json, where the gate reads it. That is all the program has to do. The entry is the posts themselves:
// posts of your own on X, all from one account, each quoting or replying directly to a different one of make.fun's
// newest posts on x.com/makefunai, make.fun or @makefunai and your play code in each one's own words; POSTS.json names
// them, and the house reads their reposts, quotes and likes from X. Nothing this program writes about the posts is scored.
//
// The POSTS.json this starter ships holds a placeholder address, so the gate refuses it as it stands (valid 0).
// Replace it with your posts' addresses before you submit.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// --- Validation added by the entry author (fail-fast before copying) ---
// Every post must be a real X status URL, all from one handle, and there
// must be between 1 and 15 of them. A bad POSTS.json fails loudly here
// instead of silently shipping an entry the gate would refuse.

const POST_URL_RE = /^https:\/\/(x\.com|twitter\.com)\/[A-Za-z0-9_]+\/status\/[0-9]+$/;

function fail(message: string): never {
  console.error(`POSTS.json invalid: ${message}`);
  process.exit(1);
}

function readPosts(): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8'));
  } catch (err) {
    fail(`could not be read or parsed: ${(err as Error).message}`);
  }
  if (typeof parsed !== 'object' || parsed === null || !('posts' in parsed)) {
    fail('must be an object with a "posts" array');
  }
  const posts = (parsed as { posts: unknown }).posts;
  if (!Array.isArray(posts)) {
    fail('"posts" must be an array');
  }
  if (posts.length < 1 || posts.length > 15) {
    fail(`"posts" must hold 1 to 15 entries, found ${posts.length}`);
  }
  const handles = new Set<string>();
  for (const [i, entry] of posts.entries()) {
    if (typeof entry !== 'string' || !POST_URL_RE.test(entry)) {
      fail(`entry ${i + 1} is not a valid X status URL: ${JSON.stringify(entry)}`);
    }
    handles.add(entry.split('/')[3]);
  }
  if (handles.size !== 1) {
    fail(`all posts must come from one X handle, found ${handles.size}: ${[...handles].join(', ')}`);
  }
  return posts as string[];
}


const validated = readPosts();

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  copyFileSync(join(BOT_DIR, 'POSTS.json'), join(OUTPUT_DIR, 'POSTS.json'));
} catch (err) {
  console.error(`POSTS.json could not be copied from ${BOT_DIR}: ${(err as Error).message}`);
  process.exit(1);
}
console.log(`Validated ${validated.length} post(s) from @${validated[0].split('/')[3]}; copied POSTS.json to ${OUTPUT_DIR}.`);
