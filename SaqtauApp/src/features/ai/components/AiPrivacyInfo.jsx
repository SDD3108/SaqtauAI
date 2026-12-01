import { useAuthStore } from '@/src/features/auth/auth.store';
import { getSavedAiConsents, revokeAiConsents, useAiConsentDialog } from '../ai-consent';
import { useEffect, useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import useI18n from '@/src/features/localization/hooks/useI18n';
import { RELEASE_LINKS } from '@/src/features/release/release.config';

export default function AiPrivacyInfo() {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const accountId = useAuthStore(s => s.account?.id);
  const token = useAuthStore(s => s.token);
  const revision = useAiConsentDialog(s => s.revision);
  const [granted, setGranted] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    setGranted([]);
    getSavedAiConsents().then(value => { if (active) setGranted(value); });
    return () => { active = false; };
  }, [accountId, token, revision]);
  const revoke = async () => {
    setBusy(true);
    try { await revokeAiConsents(); setGranted([]); }
    catch { Alert.alert(t('review.storageError')); }
    finally { setBusy(false); }
  };
  const links = [
    ['Google', 'https://policies.google.com/privacy'],
    ['OpenRouter, Inc.', 'https://openrouter.ai/privacy'],
    ...(RELEASE_LINKS.privacyPolicy ? [['SaqtauAI', RELEASE_LINKS.privacyPolicy]] : []),
  ];
  return <View className="mt-4 rounded-[20px] bg-white p-4">
    <Text accessibilityRole="header" className="font-inter-semibold text-[16px] text-[#181027]">{t('review.aiTitle')}</Text>
    <Text className="mt-2 font-inter text-[14px] leading-[21px] text-[#696372]">{t('review.once')}</Text>
    <Text className="mt-3 font-inter-medium text-[14px] text-[#181027]">{t(granted.length ? 'review.saved' : 'review.notSaved')}</Text>
    {granted.map(scope => <Text key={scope} className="mt-1 font-inter text-[14px] text-[#696372]">{t(`review.scope.${scope}`)}</Text>)}
    <Pressable accessibilityRole="button" disabled={busy || !accountId} accessibilityState={{ disabled: busy || !accountId }} onPress={revoke} className="mt-3 min-h-[48px] items-center justify-center rounded-[16px] bg-[#181027] px-4 py-3">
      <Text className="text-center font-inter-semibold text-[14px] text-white">{t('review.revoke')}</Text>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)} className="mt-2 min-h-11 justify-center">
      <Text className="font-inter-semibold text-[14px] text-[#181027] underline">{t('review.dataDetails')}</Text>
    </Pressable>
    {expanded ? ['chat', 'checkins', 'description'].map((scope) => <Text key={scope} className="mt-3 font-inter text-[14px] leading-[21px] text-[#696372]">{t(`review.${scope}`)}</Text>) : null}
    <Text className="mt-3 font-inter-semibold text-[14px] text-[#181027]">{t('review.policies')}</Text>
    {links.map(([label, url]) => <Pressable key={label} accessibilityRole="link" onPress={() => Linking.openURL(url).catch(() => Alert.alert(t('review.linkError')))} className="min-h-11 justify-center py-2">
      <Text className="font-inter-medium text-[14px] text-[#181027] underline">{label}</Text>
    </Pressable>)}
  </View>;
}
