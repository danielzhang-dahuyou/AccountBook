import type { Entry, Settings } from '../types';
import { applyRemoteConfig, db, getLedgerConfig, saveMeta } from '../db';
import { isEmptyConfig, mergeConfig, parseConfig, serializeConfig } from '../data/config';
import { groupByMonth, parseJSONL, serializeEntries } from '../data/jsonl';
import { mergeEntries } from './merge';

const API = 'https://api.github.com';

export interface SyncResult {
  pulledFiles: number;
  pushedFiles: string[];
  mergedCount: number;
  conflicts: number;
  commitSha?: string;
}

interface GitTreeItem {
  path: string;
  sha: string;
  mode: string;
  type: string;
}

class GitHubError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function headers(token: string): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

async function request<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { ...headers(token), ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let detail = '';
    try {
      const body = (await res.json()) as { message?: string };
      detail = body.message ?? '';
    } catch {
      // ignore
    }
    if (res.status === 401) throw new GitHubError('Token 无效或已过期，请在设置里更新', 401);
    if (res.status === 403 || res.status === 429) {
      const remaining = res.headers.get('x-ratelimit-remaining');
      throw new GitHubError(
        remaining === '0'
          ? 'GitHub API 额度已用尽，稍后再试'
          : `没有仓库访问权限（${detail || res.status}）`,
        res.status,
      );
    }
    if (res.status === 404) throw new GitHubError('仓库或分支不存在，或 Token 无权访问', 404);
    throw new GitHubError(detail || `GitHub API 错误 ${res.status}`, res.status);
  }
  return (await res.json()) as T;
}

function decodeBase64Utf8(b64: string): string {
  const binary = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder('utf-8').decode(bytes);
}

function encodeUtf8Base64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await fn(items[index]);
    }
  });
  await Promise.all(workers);
  return results;
}

export async function testConnection(settings: Settings): Promise<string> {
  const data = await request<{ full_name: string; private: boolean; default_branch: string }>(
    `/repos/${encodeURIComponent(settings.owner)}/${encodeURIComponent(settings.repo)}`,
    settings.token,
  );
  if (!data.private) {
    throw new Error('该仓库是公开的，为防止账本泄露已拒绝连接，请填写私有仓库');
  }
  return `${data.full_name}（私有，默认分支 ${data.default_branch}）`;
}

async function assertPrivateRepo(repoPath: string, token: string): Promise<void> {
  const data = await request<{ private: boolean }>(repoPath, token);
  if (!data.private) {
    throw new Error('目标仓库是公开的，为防止账本泄露已拒绝同步，请在设置中改用私有仓库');
  }
}

export async function syncWithVault(settings: Settings): Promise<SyncResult> {
  if (!settings.owner || !settings.repo || !settings.token) {
    throw new Error('请先在设置里填写 GitHub 仓库与 Token');
  }

  const repoPath = `/repos/${encodeURIComponent(settings.owner)}/${encodeURIComponent(settings.repo)}`;
  await assertPrivateRepo(repoPath, settings.token);

  for (let attempt = 0; attempt < 4; attempt++) {
    const ref = await request<{ object: { sha: string } }>(
      `${repoPath}/git/ref/heads/${encodeURIComponent(settings.branch)}`,
      settings.token,
    );
    const commitSha = ref.object.sha;
    const commit = await request<{ tree: { sha: string } }>(
      `${repoPath}/git/commits/${commitSha}`,
      settings.token,
    );
    const tree = await request<{ tree: GitTreeItem[]; truncated: boolean }>(
      `${repoPath}/git/trees/${commit.tree.sha}?recursive=1`,
      settings.token,
    );
    if (tree.truncated) throw new Error('仓库过大，暂不支持自动同步');

    const dataFiles = new Map(
      tree.tree
        .filter((item) => item.type === 'blob' && /^data\/\d{4}\/\d{2}\.jsonl$/.test(item.path))
        .map((item) => [item.path, item.sha]),
    );

    const configPath = 'meta/config.json';
    const configSha = tree.tree.find((item) => item.path === configPath && item.type === 'blob')?.sha;

    const local = await db.entries.toArray();

    // 个人账本按月分片，文件数极少；每次全量读取远端月份文件，
    // 才能精确判断哪些月份真正有变化，避免产生无意义的空提交。
    const filesToFetch = [...dataFiles.entries(), ...(configSha ? [[configPath, configSha] as [string, string]] : [])];
    const remoteRows = await mapLimit(filesToFetch, 6, async ([path, sha]) => {
      const blob = await request<{ content: string; encoding: string }>(
        `${repoPath}/git/blobs/${sha}`,
        settings.token,
      );
      const text = blob.encoding === 'base64' ? decodeBase64Utf8(blob.content) : blob.content;
      return { path, sha, text };
    });

    const configRow = remoteRows.find((r) => r.path === configPath);
    const remoteConfig = parseConfig(configRow?.text ?? '');
    const configResult = mergeConfig(await getLedgerConfig(), remoteConfig);
    if (configResult.changedLocally) {
      await applyRemoteConfig(configResult.merged);
    }

    const allRemote: Entry[] = remoteRows
      .filter((r) => r.path !== configPath)
      .flatMap((row) => parseJSONL(row.text));
    const result = mergeEntries(local, allRemote);

    if (result.newConflicts.length) {
      await db.conflicts.bulkPut(result.newConflicts);
    }
    if (result.changedLocally) {
      await db.entries.clear();
      await db.entries.bulkPut(result.merged);
    }

    const remoteByPath = new Map(remoteRows.map((r) => [r.path, r.text]));
    const mergedByMonth = groupByMonth(result.merged);
    const treeUpdates: Array<{
      path: string;
      mode: string;
      type: string;
      sha?: string | null;
      content?: string;
    }> = [];
    const pushedFiles: string[] = [];

    for (const [path] of dataFiles) {
      const month = path.slice(5, 12).replace('/', '-');
      const nextText = serializeEntries(mergedByMonth.get(month) ?? []);
      const prevText = remoteByPath.get(path);
      if (prevText === undefined || prevText !== nextText) {
        if (!mergedByMonth.has(month)) {
          treeUpdates.push({ path, mode: '100644', type: 'blob', sha: null });
        } else {
          treeUpdates.push({
            path,
            mode: '100644',
            type: 'blob',
            content: encodeUtf8Base64(nextText),
          });
        }
        pushedFiles.push(path);
      }
    }

    for (const [month] of mergedByMonth) {
      const path = `data/${month.slice(0, 4)}/${month.slice(5, 7)}.jsonl`;
      if (dataFiles.has(path)) continue;
      treeUpdates.push({
        path,
        mode: '100644',
        type: 'blob',
        content: encodeUtf8Base64(serializeEntries(mergedByMonth.get(month)!)),
      });
      pushedFiles.push(path);
    }

    const nextConfigText = serializeConfig(configResult.merged);
    if (
      (configRow === undefined && !isEmptyConfig(configResult.merged)) ||
      (configRow !== undefined && configRow.text !== nextConfigText)
    ) {
      treeUpdates.push({
        path: configPath,
        mode: '100644',
        type: 'blob',
        content: encodeUtf8Base64(nextConfigText),
      });
      pushedFiles.push(configPath);
    }

    const nextBlobSha = Object.fromEntries([
      ...dataFiles,
      ...(configSha ? [[configPath, configSha] as [string, string]] : []),
    ]);

    if (treeUpdates.length === 0) {
      await saveMeta({ lastSyncAt: Date.now(), blobSha: nextBlobSha, lastError: '' });
      return {
        pulledFiles: filesToFetch.length,
        pushedFiles: [],
        mergedCount: result.merged.length,
        conflicts: result.newConflicts.length,
      };
    }

    const newTree = await request<{ sha: string }>(`${repoPath}/git/trees`, settings.token, {
      method: 'POST',
      body: JSON.stringify({ base_tree: commit.tree.sha, tree: treeUpdates }),
    });
    const newCommit = await request<{ sha: string }>(`${repoPath}/git/commits`, settings.token, {
      method: 'POST',
      body: JSON.stringify({
        message: `sync: ledger ${new Date().toISOString().slice(0, 16).replace('T', ' ')}`,
        tree: newTree.sha,
        parents: [commitSha],
      }),
    });
    try {
      await request(`${repoPath}/git/refs/heads/${encodeURIComponent(settings.branch)}`, settings.token, {
        method: 'PATCH',
        body: JSON.stringify({ sha: newCommit.sha, force: false }),
      });
    } catch (err) {
      if (err instanceof GitHubError && err.status === 422 && attempt < 3) continue;
      throw err;
    }

    await saveMeta({ lastSyncAt: Date.now(), blobSha: nextBlobSha, lastError: '' });
    return {
      pulledFiles: filesToFetch.length,
      pushedFiles,
      mergedCount: result.merged.length,
      conflicts: result.newConflicts.length,
      commitSha: newCommit.sha,
    };
  }

  throw new Error('同步冲突重试次数已用尽，请手动触发一次同步');
}
