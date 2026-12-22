import 'server-only';

// Keeps a copy of every PUBLISHED docs page in the GitHub repo, as Markdown.
// Drafts are never sent: the repo may be public. The copies live on their own branch,
// so saving a page doesn't rebuild the website. Needs GITHUB_TOKEN (Contents: read and write).
const BRANCH = 'docs-content';

export const githubReady = () => !!process.env.GITHUB_TOKEN;

function repo(): string {
  const owner = process.env.VERCEL_GIT_REPO_OWNER || 'mixedsz';
  const name = process.env.VERCEL_GIT_REPO_SLUG || '1234124124214124';
  return `/repos/${owner}/${name}`;
}

async function github<T>(method: string, path: string, body?: unknown): Promise<T | null> {
  const res = await fetch(`https://api.github.com${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
      'User-Agent': 'flakedev-admin',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
  });
  if (res.status === 404 && method === 'GET') return null;
  if (res.status === 401) throw new Error('GitHub did not accept the token. It may have expired.');
  if (res.status === 403 || res.status === 404) throw new Error('The GitHub token needs "Contents: read and write" for this repository.');
  if (!res.ok) throw new Error(`GitHub returned an error (HTTP ${res.status}).`);
  return (await res.json()) as T;
}

async function ensureBranch(): Promise<void> {
  if (await github('GET', `${repo()}/git/ref/heads/${BRANCH}`)) return;
  // Start from the deployed version, whose vercel.json tells Vercel not to build this branch
  let sha = process.env.VERCEL_GIT_COMMIT_SHA;
  if (!sha) {
    const info = await github<{ default_branch: string }>('GET', repo());
    sha = (await github<{ object: { sha: string } }>('GET', `${repo()}/git/ref/heads/${info?.default_branch}`))?.object.sha;
  }
  await github('POST', `${repo()}/git/refs`, { ref: `refs/heads/${BRANCH}`, sha });
}

const file = (slug: string) => `${repo()}/contents/docs/${slug}.md`;
const current = (slug: string) => github<{ sha: string; content: string }>('GET', `${file(slug)}?ref=${BRANCH}`);

/** Saves a page, then reads it back from GitHub to be sure it is there. */
export async function saveDocToGitHub(slug: string, markdown: string): Promise<void> {
  await ensureBranch();
  const old = await current(slug);
  const content = Buffer.from(markdown).toString('base64');
  if (old && old.content.replace(/\s/g, '') === content) return;
  await github('PUT', file(slug), { message: `docs: publish ${slug}`, content, branch: BRANCH, ...(old && { sha: old.sha }) });
  const saved = await current(slug);
  if (saved?.content.replace(/\s/g, '') !== content) throw new Error('GitHub accepted the page, but it did not read back correctly.');
}

export async function removeDocFromGitHub(slug: string): Promise<void> {
  const old = await current(slug);
  if (old) await github('DELETE', file(slug), { message: `docs: remove ${slug}`, sha: old.sha, branch: BRANCH });
}

export async function checkGitHub(): Promise<string> {
  const info = await github<{ full_name: string; permissions?: { push?: boolean } }>('GET', repo());
  if (!info) throw new Error('The GitHub token can\'t see this repository.');
  await ensureBranch(); // proves the token can write
  return `Published pages are copied to the ${BRANCH} branch of ${info.full_name}.`;
}
