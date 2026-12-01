import { useEffect } from 'react';
import { Alert, Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePathname } from 'expo-router';
import useI18n from '@/src/features/localization/hooks/useI18n';
import { RELEASE_LINKS } from '@/src/features/release/release.config';
import { cancelAiConsent, finishAiConsent, useAiConsentDialog } from '../ai-consent';

export default function AiConsentDialog() {
  const pending = useAiConsentDialog((s) => s.pending);
  const { t } = useI18n();
  const storageError = useAiConsentDialog(s => s.storageError);
  useEffect(() => { if (storageError) Alert.alert(t('review.storageError')); }, [storageError, t]);
  const pathname = usePathname();
  // Navigation/sign-out/unmount must not leave a stale approval dialog alive.
  useEffect(() => () => cancelAiConsent(), [pathname]);
  if (!pending) return null;
  const open = (url) => Linking.openURL(url).catch(() => Alert.alert(t('review.linkError')));
  const viaOpenRouter = ['description', 'intent'].includes(pending.scope);
  return (
    <Modal visible transparent animationType="fade" onRequestClose={() => finishAiConsent(pending.id, false)}>
      <SafeAreaView className="flex-1 justify-center bg-black/40 px-4 py-4" accessibilityViewIsModal>
        <View className="max-h-[92%] w-full max-w-[600px] self-center rounded-[24px] bg-[#F7F7F8]">
          <ScrollView contentContainerStyle={{ padding: 22 }} keyboardShouldPersistTaps="handled">
            <Text accessibilityRole="header" className="font-inter-bold text-[23px] leading-[29px] text-[#181027]">{t('review.aiTitle')}</Text>
            <Text className="mt-4 font-inter text-[15px] leading-[23px] text-[#696372]">{t(`review.${pending.scope}`)}</Text>
            <Text className="mt-4 font-inter text-[14px] leading-[21px] text-[#696372]">{t('review.once')}</Text>
            <Text className="mt-4 font-inter-semibold text-[14px] text-[#181027]">{t('review.policies')}</Text>
            <Pressable accessibilityRole="link" onPress={() => open('https://policies.google.com/privacy')} className="min-h-11 justify-center py-2">
              <Text className="font-inter-medium text-[14px] text-[#181027] underline">Google</Text>
            </Pressable>
            {viaOpenRouter ? <Pressable accessibilityRole="link" onPress={() => open('https://openrouter.ai/privacy')} className="min-h-11 justify-center py-2">
              <Text className="font-inter-medium text-[14px] text-[#181027] underline">OpenRouter, Inc.</Text>
            </Pressable> : null}
            {RELEASE_LINKS.privacyPolicy ? <Pressable accessibilityRole="link" onPress={() => open(RELEASE_LINKS.privacyPolicy)} className="min-h-11 justify-center py-2">
              <Text className="font-inter-medium text-[14px] text-[#181027] underline">SaqtauAI</Text>
            </Pressable> : null}
            <Pressable accessibilityRole="button" disabled={pending.saving} accessibilityState={{ disabled: pending.saving }} onPress={() => finishAiConsent(pending.id, true)} className="mt-4 min-h-[48px] items-center justify-center rounded-[16px] bg-[#181027] px-4 py-3">
              <Text className="text-center font-inter-semibold text-[15px] text-white">{t('review.allow')}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => finishAiConsent(pending.id, false)} className="mt-3 min-h-[48px] items-center justify-center rounded-[16px] bg-[#E8E5EC] px-4 py-3">
              <Text className="text-center font-inter-semibold text-[15px] text-[#181027]">{t('review.decline')}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
}
