import { create } from 'zustand';
import { getSecureItem, setSecureItem, removeSecureItem } from '@/src/services/storage/secure-storage';

// Bump the affected scope whenever recipients, data categories or terms change.
export const AI_CONSENT_VERSIONS = Object.freeze({
  chat: 'google-chat-v2',
  checkins: 'google-chat-checkins-v2',
  intent: 'openrouter-google-intent-v2',
  description: 'openrouter-google-description-v2',
});
export const useAiConsentDialog = create(() => ({ pending: null, revision: 0, storageError: false }));
let identity = () => null;
let sequence = 0;
let revision = 0;
let resolvePending = null;
let writes = Promise.resolve();
const blocked = new Set();
export function configureAiConsentIdentity(getIdentity) { identity = getIdentity; }
export function getAiConsentRevision() { return revision; }
function current() {
  const value = identity();
  return value?.token && value?.account?.id ? { token: value.token, id: String(value.account.id) } : null;
}
function same(a) {
  const b = current();
  return a && b && a.id === b.id && a.token === b.token;
}
function key(id) { return `saqtau.ai-consent.v2.${Array.from(id).map(c => c.codePointAt(0).toString(16)).join('-')}`; }
function enqueue(task) {
  const result = writes.then(task);
  writes = result.catch(() => {});
  return result;
}
async function read(id) {
  if (blocked.has(id)) return {};
  try {
    const value = JSON.parse(await getSecureItem(key(id)) || '{}');
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
export async function getSavedAiConsents() {
  const owner = current();
  if (!owner) return [];
  await writes;
  const values = await read(owner.id);
  if (!same(owner)) return [];
  return Object.keys(AI_CONSENT_VERSIONS).filter(scope => values[scope]?.version === AI_CONSENT_VERSIONS[scope]);
}
export function aiConsentScope(path, method, body) {
  if (method !== 'POST') return null;
  const endpoint = path.split('?')[0].replace(/\/$/, '');
  if (endpoint === '/ai/chat') {
    if (!body || typeof body !== 'object' || Array.isArray(body) ||
        (body.include_checkins !== undefined && typeof body.include_checkins !== 'boolean')) return 'invalidPayload';
    return body.include_checkins === true ? 'checkins' : 'chat';
  }
  if (endpoint === '/ai/intent') return 'intent';
  if (/^\/measurements\/[^/]+\/description$/.test(endpoint)) return 'description';
  if (['/ai/transcribe', '/kids/voice', '/kids/tts'].includes(endpoint)) return 'disabledVoice';
  return null;
}


export function cancelAiConsent() {
  const resolve = resolvePending;
  resolvePending = null;
  useAiConsentDialog.setState({ pending: null });
  resolve?.(false);
}
export async function finishAiConsent(id, allowed = false) {
  const pending = useAiConsentDialog.getState().pending;
  if (pending?.id !== id || pending.saving) return;
  if (!allowed) { cancelAiConsent(); return; }
  const resolve = resolvePending;
  useAiConsentDialog.setState({ pending: { ...pending, saving: true }, storageError: false });
  try {
    await enqueue(async () => {
      if (!same(pending.owner) || revision !== pending.revision || useAiConsentDialog.getState().pending?.id !== id) return;
      const values = await read(pending.owner.id);
      values[pending.scope] = { version: AI_CONSENT_VERSIONS[pending.scope], acceptedAt: new Date().toISOString() };
      await setSecureItem(key(pending.owner.id), JSON.stringify(values));
      blocked.delete(pending.owner.id);
    });
    if (useAiConsentDialog.getState().pending?.id !== id) return;
    const valid = same(pending.owner) && revision === pending.revision;
    resolvePending = null;
    useAiConsentDialog.setState(s => ({ pending: null, revision: s.revision + 1 }));
    resolve?.(valid);
  } catch {
    if (useAiConsentDialog.getState().pending?.id !== id) return;
    resolvePending = null;
    useAiConsentDialog.setState({ pending: null, storageError: true });
    resolve?.(false);
  }
}
export async function requestAiConsent(scope, token) {
  const owner = current();
  if (!AI_CONSENT_VERSIONS[scope] || !owner || owner.token !== token) return false;
  const started = revision;
  await writes;
  const values = await read(owner.id);
  if (!same(owner) || revision !== started) return false;
  if (values[scope]?.version === AI_CONSENT_VERSIONS[scope]) return true;
  if (useAiConsentDialog.getState().pending) return false;
  return new Promise(resolve => {
    resolvePending = resolve;
    useAiConsentDialog.setState({ storageError: false, pending: { id: ++sequence, scope, owner, revision: started, saving: false } });
  });
}
export async function revokeAiConsents() {
  const owner = current();
  if (!owner) return;
  revision += 1;
  blocked.add(owner.id); // Fail closed even if native storage fails.
  cancelAiConsent();
  useAiConsentDialog.setState(s => ({ revision: s.revision + 1, storageError: false }));
  try {
    await enqueue(() => removeSecureItem(key(owner.id)));
  } catch (error) {
    useAiConsentDialog.setState({ storageError: true });
    throw error;
  }
}
