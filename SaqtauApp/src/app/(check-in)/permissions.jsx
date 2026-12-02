import useI18n from "@/src/features/localization/hooks/useI18n";
import { Activity, Camera, Mic } from "lucide-react-native";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Image,
  Linking,
  Pressable,
  Text,
  View,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import PermissionRow from "@/src/features/check-in/components/PermissionRow";
import {
  getCameraPermission,
  requestCameraPermission,
} from "@/src/services/permissions/camera";
import {
  getMicrophonePermission,
  requestMicrophonePermission,
} from "@/src/services/permissions/microphone";
import {
  getMotionPermission,
  isMotionAvailable,
  requestMotionPermission,
} from "@/src/services/permissions/motion";

function normalizePermission(permission) {
  if (!permission) {
    return {
      granted: false,
      status: "undetermined",
      canAskAgain: true,
    };
  }

  return {
    granted: Boolean(permission.granted),
    status: permission.status || "undetermined",
    canAskAgain: permission.canAskAgain !== false,
  };
}

export default function PermissionsScreen() {
  const { t } = useI18n();
  const [camera, setCamera] = useState(null);
  const [motion, setMotion] = useState(null);
  const [microphone, setMicrophone] = useState(null);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);

    try {
      const [cameraPermission, microphonePermission, motionAvailable] =
        await Promise.all([
          getCameraPermission(),
          getMicrophonePermission(),
          isMotionAvailable(),
        ]);

      let motionPermission = null;

      if (motionAvailable) {
        motionPermission = await getMotionPermission();
      }

      setCamera(normalizePermission(cameraPermission));

      setMicrophone(normalizePermission(microphonePermission));

      setMotion(
        motionAvailable
          ? normalizePermission(motionPermission)
          : {
              granted: false,
              status: "unavailable",
              canAskAgain: false,
              unavailable: true,
            },
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refresh();
      }
    });

    return () => subscription.remove();
  }, [refresh]);

  async function requestSingle(type) {
    setMessage("");

    const current = {
      camera,
      motion,
      microphone,
    }[type];

    if (current?.status === "denied" && current?.canAskAgain === false) {
      await Linking.openSettings();
      return;
    }

    if (type === "camera") {
      const result = await requestCameraPermission();
      setCamera(normalizePermission(result));
      return;
    }

    if (type === "motion") {
      const available = await isMotionAvailable();

      if (!available) {
        setMotion({
          granted: false,
          status: "unavailable",
          canAskAgain: false,
          unavailable: true,
        });
        return;
      }

      const result = await requestMotionPermission();
      setMotion(normalizePermission(result));
      return;
    }

    const result = await requestMicrophonePermission();
    setMicrophone(normalizePermission(result));
  }

  async function handleContinue() {
    setRequesting(true);
    setMessage("");

    try {
      let cameraResult = camera;
      let motionResult = motion;
      let microphoneResult = microphone;

      if (!cameraResult?.granted) {
        const result = await requestCameraPermission();
        cameraResult = normalizePermission(result);
        setCamera(cameraResult);
      }

      if (!motionResult?.granted) {
        const available = await isMotionAvailable();

        if (available) {
          const result = await requestMotionPermission();
          motionResult = normalizePermission(result);
          setMotion(motionResult);
        } else {
          motionResult = {
            granted: false,
            status: "unavailable",
            canAskAgain: false,
            unavailable: true,
          };
          setMotion(motionResult);
        }
      }

      if (microphoneResult?.status === "undetermined") {
        const result = await requestMicrophonePermission();
        microphoneResult = normalizePermission(result);
        setMicrophone(microphoneResult);
      }

      if (!cameraResult?.granted || !motionResult?.granted) {
        setMessage(t("checkin.required"));
        return;
      }

      router.push("/(check-in)/capture");
    } finally {
      setRequesting(false);
    }
  }

  const requiredGranted = camera?.granted && motion?.granted;

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-[#ECECEC]">
        <ActivityIndicator color="#181027" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-[#ECECEC]" edges={["top", "bottom"]}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow px-6 pb-6"
        showsVerticalScrollIndicator
        keyboardShouldPersistTaps="handled"
      >
        <View className="w-full max-w-[600px] grow self-center">
          <Pressable
            accessibilityRole="button"
            onPress={() => router.back()}
            className="h-11 w-11 items-start justify-center"
          >
            <Text className="font-inter-medium text-[16px] text-[#181027]">
              {t("common.back")}
            </Text>
          </Pressable>

          <View className="mt-8">
            <Image
              source={require("@/assets/images/Logo2.png")}
              accessibilityLabel="Saqtau AI"
              resizeMode="contain"
              style={{ width: 140, height: 36 }}
            />

            <Text className="mt-6 font-inter-extrabold text-[34px] leading-[40px] tracking-[-1.1px] text-[#181027]">
              {t("checkin.permissionsTitle")}
            </Text>

            <Text className="mt-4 max-w-[340px] font-inter text-[16px] leading-[23px] text-[#807B89]">
              {t("checkin.permissionsBody")}
            </Text>
          </View>

          <View className="mt-8">
            <PermissionRow
              title={t("checkin.camera")}
              description={t("checkin.cameraBody")}
              Icon={Camera}
              permission={camera}
              onPress={() => requestSingle("camera")}
            />

            <PermissionRow
              title={t("checkin.motion")}
              description={t("checkin.motionBody")}
              Icon={Activity}
              permission={motion}
              onPress={() => requestSingle("motion")}
            />

            <PermissionRow
              title={t("checkin.microphone")}
              description={t("checkin.microphoneBody")}
              Icon={Mic}
              permission={microphone}
              optional
              onPress={() => requestSingle("microphone")}
            />
          </View>

          <View className="mt-auto pb-3 pt-6">
            {message ? (
              <Text className="mb-3 text-center font-inter-medium text-[13px] leading-[18px] text-[#A45353]">
                {message}
              </Text>
            ) : null}

            <Pressable
              accessibilityRole="button"
              disabled={requesting}
              onPress={handleContinue}
              className="min-h-[58px] items-center justify-center rounded-[16px] bg-[#181027] px-5 py-4 active:opacity-90 disabled:opacity-60"
            >
              {requesting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text className="text-center font-inter-semibold text-[16px] text-white">
                  {requiredGranted
                    ? t("checkin.continue")
                    : t("checkin.allowContinue")}
                </Text>
              )}
            </Pressable>

            <Text className="mt-3 text-center font-inter text-[12px] leading-[17px] text-[#807B89]">
              {t("checkin.permissionsLater")}
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
