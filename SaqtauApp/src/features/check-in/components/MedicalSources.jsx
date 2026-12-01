import { useState } from 'react';
import { Alert, Linking, Pressable, Text, View } from 'react-native';
import useI18n from '@/src/features/localization/hooks/useI18n';

const REFERENCES = [
  ['pulse', 'American Heart Association. All About Heart Rate.', 'https://www.heart.org/en/health-topics/high-blood-pressure/the-facts-about-high-blood-pressure/all-about-heart-rate-pulse'],
  ['hrv', 'ESC/NASPE Task Force (1996). Heart rate variability: standards of measurement, physiological interpretation and clinical use. Circulation 93:1043–1065.', 'https://pubmed.ncbi.nlm.nih.gov/8598068/'],
  ['short', 'Muñoz et al. (2015). Validity of (Ultra-)Short Recordings for Heart Rate Variability Measurements. PLoS ONE 10:e0138921.', 'https://doi.org/10.1371/journal.pone.0138921'],
  ['factorize', 'Joshi, Agaian & Cho (2024). FactorizePhys: Matrix Factorization for Multidimensional Attention in Remote Physiological Sensing. NeurIPS.', 'https://arxiv.org/abs/2411.01542'],
  ['rppg', 'Wang et al. (2017). Algorithmic Principles of Remote PPG.', 'https://pubmed.ncbi.nlm.nih.gov/28113245/'],
  ['breathing', 'Charlton et al. (2018). Breathing Rate Estimation From the ECG and PPG: A Review.', 'https://pubmed.ncbi.nlm.nih.gov/29990026/'],
  ['bcg', 'Landreani et al. (2019). Assessment of Ultra-Short Heart Variability Indices Derived by Smartphone Accelerometers for Stress Detection.', 'https://pubmed.ncbi.nlm.nih.gov/31466391/'],
  ['stress', 'Baevsky & Chernikova (2017). Heart rate variability analysis: physiological foundations and main methods.', 'https://cardiometry.net/issues/no10-may-2017/heart-rate-variability-analysis'],
  ['exercises', 'NHS. Breathing exercises for stress.', 'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/'],
];

export default function MedicalSources({ initiallyOpen = false }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(initiallyOpen);
  return (
    <View className="mt-4 rounded-[20px] bg-white p-4">
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} className="min-h-11 justify-center">
        <Text className="font-inter-semibold text-[15px] text-[#181027]">{t('review.sources')} {open ? '−' : '+'}</Text>
        <Text className="mt-1 font-inter text-[12px] leading-[18px] text-[#807B89]">{t('review.sourcesIntro')}</Text>
      </Pressable>
      {open ? <View className="mt-2">
        <Text className="font-inter text-[13px] leading-[20px] text-[#696372]">{t('review.limitations')}</Text>
        <Text className="mt-3 font-inter text-[13px] leading-[20px] text-[#696372]">{t('review.definitions')}</Text>
        {REFERENCES.map(([key, citation, url]) => (
          <Pressable key={key} accessibilityRole="link" accessibilityLabel={`${t(`review.source.${key}`)}: ${citation}`} onPress={() => Linking.openURL(url).catch(() => Alert.alert(t('review.linkError')))} className="mt-3 min-h-11 border-t border-[#E7E5EA] pt-3">
            <Text className="font-inter-semibold text-[14px] text-[#181027]">{t(`review.source.${key}`)}</Text>
            <Text className="mt-1 font-inter text-[13px] leading-[19px] text-[#3E527B] underline">{citation} ↗</Text>
          </Pressable>
        ))}
        <Text className="mt-4 font-inter text-[13px] leading-[20px] text-[#696372]">{t('review.proprietary')}</Text>
        <Text className="mt-3 font-inter text-[13px] leading-[20px] text-[#696372]">{t('review.aiLimits')}</Text>
      </View> : null}
    </View>
  );
}
