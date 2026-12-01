import { ApiError, apiRequest } from '@/src/services/api/client';
import { tNow } from '@/src/features/localization/localization.store';
function firstText(...values) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }

  return '';
}
// Provider credentials and the trusted wellness context belong to Django only.
export async function sendAiMessage(turn) {
  const data = await apiRequest('/ai/chat/', { method: 'POST', body: turn, timeout: 60000 });
  if (data?.request_id !== turn.request_id || typeof data?.reply !== 'string' ||
      !data.reply.trim() || data.reply.length > 6000) {
    throw new ApiError('Invalid chat response', 502);
  }
  return {
    text: data.reply.trim(),
    intent: ['start_checkin', 'view_trends'].includes(data.intent) ? data.intent : '',
  };
}
export async function transcribeAiAudio() {
  throw new ApiError(tNow('review.voiceDisabled'), 403, null, 'AI_VOICE_DISABLED');
}
