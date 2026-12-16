import { migrateData } from '../store/migration';
import {
  clearSyncConfig as clearStoredSyncConfig,
  loadSyncConfig,
  saveSyncConfig,
} from '../store/storage';
import { getLocalISOString } from '../utils/date';

export const PAIRING_PREFIX = 'LIFEOS-SYNC-V1:';
const GITHUB_API_BASE = 'https://api.github.com';

// ============================================================
// UTF-8 Safe Base64 Utilities (handles Traditional Chinese & Emoji)
// ============================================================

export function utf8ToBase64(str) {
  const bytes = new TextEncoder().encode(str);
  const chunkSize = 0x2000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToUtf8(b64) {
  const cleaned = (b64 || '').replace(/\s+/g, '');
  const binary = atob(cleaned);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

// ============================================================
// Sync Configuration & Pairing String Helpers (BYOK Device-Only)
// ============================================================

export function getSyncConfig() {
  return loadSyncConfig();
}

export function updateSyncConfig(partial) {
  const next = { ...loadSyncConfig(), ...partial };
  saveSyncConfig(next);
  return next;
}

export function clearSyncConfig() {
  return clearStoredSyncConfig();
}

export function isSyncConfigured(config = loadSyncConfig()) {
  return Boolean(
    config &&
      config.enabled &&
      config.username?.trim() &&
      config.repo?.trim() &&
      config.branch?.trim() &&
      config.filePath?.trim() &&
      config.pat?.trim()
  );
}

/**
 * Encode BYOK configuration into a portable pairing string for new device setup.
 * Note: contains the user's Fine-grained PAT — handle securely and never commit/share publicly.
 */
export function encodePairingString(config) {
  const payload = {
    v: 1,
    username: (config.username || '').trim(),
    repo: (config.repo || '').trim(),
    branch: (config.branch || 'main').trim() || 'main',
    filePath: (config.filePath || 'data.json').trim() || 'data.json',
    pat: (config.pat || '').trim(),
    enabled: true,
  };
  if (!payload.username || !payload.repo || !payload.pat) {
    throw new Error('請先填妥 GitHub 用戶名、Repo 名稱同 Fine-grained PAT 再產生配對字串');
  }
  return `${PAIRING_PREFIX}${utf8ToBase64(JSON.stringify(payload))}`;
}

export function decodePairingString(rawStr) {
  const trimmed = (rawStr || '').trim();
  if (!trimmed.startsWith(PAIRING_PREFIX)) {
    throw new Error('配對字串格式無效（須以 LIFEOS-SYNC-V1: 開頭）');
  }
  let parsed;
  try {
    const jsonText = base64ToUtf8(trimmed.slice(PAIRING_PREFIX.length));
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('無法解析配對字串，請檢查有冇漏貼字元');
  }
  if (
    !parsed ||
    typeof parsed !== 'object' ||
    !parsed.username?.trim() ||
    !parsed.repo?.trim() ||
    !parsed.pat?.trim()
  ) {
    throw new Error('配對字串缺少必要欄位（username / repo / pat）');
  }
  return {
    enabled: parsed.enabled !== false,
    username: parsed.username.trim(),
    repo: parsed.repo.trim(),
    branch: (parsed.branch || 'main').trim() || 'main',
    filePath: (parsed.filePath || 'data.json').trim() || 'data.json',
    pat: parsed.pat.trim(),
  };
}

// ============================================================
// GitHub Contents API Client
// ============================================================

function encodeRepoPath(filePath) {
  return (filePath || 'data.json')
    .split('/')
    .map((seg) => seg.trim())
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/');
}

function buildHeaders(pat) {
  return {
    Authorization: `Bearer ${pat.trim()}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function mapGitHubError(status, bodyJson, contextLabel = 'GitHub API') {
  const apiMsg = bodyJson?.message ? `（${bodyJson.message}）` : '';
  if (status === 401) {
    return new Error(`Token 無效或已過期，請檢查 Fine-grained PAT${apiMsg}`);
  }
  if (status === 403) {
    return new Error(
      `權限不足，請確認 PAT 已授權此 Repo 嘅 Contents「Read and write」權限${apiMsg}`
    );
  }
  if (status === 404) {
    return new Error(`搵唔到指定 Repo、分支或檔案路徑${apiMsg}`);
  }
  return new Error(`${contextLabel} 失敗（HTTP ${status}）${apiMsg}`);
}

export async function fetchRemoteFile(config) {
  const owner = config.username.trim();
  const repo = config.repo.trim();
  const branch = (config.branch || 'main').trim();
  const encodedPath = encodeRepoPath(config.filePath);

  const url = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}/contents/${encodedPath}?ref=${encodeURIComponent(branch)}`;

  const res = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(config.pat),
    cache: 'no-store',
  });

  if (res.status === 404) {
    return { exists: false, sha: null, data: null };
  }

  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    throw mapGitHubError(res.status, body, '讀取雲端檔案');
  }

  if (!body || typeof body.content !== 'string') {
    throw new Error('GitHub 回傳內容格式異常，缺少檔案內容');
  }

  let decodedJson;
  try {
    decodedJson = JSON.parse(base64ToUtf8(body.content));
  } catch {
    throw new Error('雲端 data.json 無法解析為有效 JSON');
  }

  return {
    exists: true,
    sha: body.sha || null,
    data: migrateData(decodedJson),
  };
}

export async function testConnection(config) {
  const owner = config.username?.trim();
  const repo = config.repo?.trim();
  const pat = config.pat?.trim();

  if (!owner || !repo || !pat) {
    throw new Error('請填寫 GitHub 用戶名、Repo 名稱同 Fine-grained PAT');
  }

  const repoUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const repoRes = await fetch(repoUrl, {
    method: 'GET',
    headers: buildHeaders(pat),
    cache: 'no-store',
  });

  let repoBody = null;
  try {
    repoBody = await repoRes.json();
  } catch {
    repoBody = null;
  }

  if (!repoRes.ok) {
    throw mapGitHubError(repoRes.status, repoBody, '連接 Repo');
  }

  const fileStatus = await fetchRemoteFile(config);
  return {
    ok: true,
    privateRepo: Boolean(repoBody?.private),
    fileExists: fileStatus.exists,
    sha: fileStatus.sha,
    remoteLastUpdated: fileStatus.data?.lastUpdated || null,
  };
}

/**
 * Push local data.json to GitHub Private Repo with SHA & timestamp conflict protection.
 * Returns:
 *  - { status: 'synced', sha, syncedAt }
 *  - { status: 'conflict', reason: 'SHA_MISMATCH' | 'REMOTE_NEWER' | 'HTTP_409', remoteData, remoteSha }
 */
export async function pushRemoteFile(config, data, { expectedSha = null, force = false } = {}) {
  const owner = config.username.trim();
  const repo = config.repo.trim();
  const branch = (config.branch || 'main').trim();
  const encodedPath = encodeRepoPath(config.filePath);

  const remote = await fetchRemoteFile(config);

  if (!force && remote.exists) {
    if (expectedSha && remote.sha && remote.sha !== expectedSha) {
      return {
        status: 'conflict',
        reason: 'SHA_MISMATCH',
        remoteData: remote.data,
        remoteSha: remote.sha,
      };
    }

    const remoteTs = remote.data?.lastUpdated ? Date.parse(remote.data.lastUpdated) : 0;
    const localTs = data?.lastUpdated ? Date.parse(data.lastUpdated) : 0;
    const lastSyncedTs = config?.lastSyncedAt ? Date.parse(config.lastSyncedAt) : 0;

    if (!expectedSha && remoteTs > localTs) {
      return {
        status: 'conflict',
        reason: 'REMOTE_NEWER',
        remoteData: remote.data,
        remoteSha: remote.sha,
      };
    }

    if (lastSyncedTs > 0 && remoteTs > lastSyncedTs && remote.sha !== expectedSha) {
      return {
        status: 'conflict',
        reason: 'REMOTE_NEWER',
        remoteData: remote.data,
        remoteSha: remote.sha,
      };
    }
  }

  // Always serialize pure Life OS data (never includes BYOK sync config)
  const cleanPayload = migrateData(data);
  const contentBase64 = utf8ToBase64(JSON.stringify(cleanPayload, null, 2));

  const putUrl = `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(
    repo
  )}/contents/${encodedPath}`;

  const bodyPayload = {
    message: `Life OS sync: ${cleanPayload.lastUpdated}`,
    content: contentBase64,
    branch,
    ...(remote.exists && remote.sha ? { sha: remote.sha } : {}),
  };

  const putRes = await fetch(putUrl, {
    method: 'PUT',
    headers: {
      ...buildHeaders(config.pat),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(bodyPayload),
  });

  let putBody = null;
  try {
    putBody = await putRes.json();
  } catch {
    putBody = null;
  }

  if (putRes.status === 409 || putRes.status === 422) {
    const latestRemote = await fetchRemoteFile(config).catch(() => ({
      exists: remote.exists,
      sha: remote.sha,
      data: remote.data,
    }));
    return {
      status: 'conflict',
      reason: 'HTTP_409',
      remoteData: latestRemote.data,
      remoteSha: latestRemote.sha,
    };
  }

  if (!putRes.ok) {
    throw mapGitHubError(putRes.status, putBody, '推送雲端檔案');
  }

  return {
    status: 'synced',
    sha: putBody?.content?.sha || null,
    syncedAt: getLocalISOString(),
  };
}
