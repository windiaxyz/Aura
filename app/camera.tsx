import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { PrimaryButton } from "@/components/PrimaryButton";
import { palette, spacing, typography } from "@/theme/theme";

export default function CameraScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView | null>(null);
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  const capture = useCallback(async () => {
    if (!cameraRef.current || busy) return;
    setBusy(true);
    try {
      Haptics.selectionAsync();
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.85,
        skipProcessing: false,
      });
      if (!photo?.uri) {
        setBusy(false);
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.push({ pathname: "/analyzing", params: { uri: photo.uri } });
    } catch {
      setBusy(false);
    }
  }, [busy, router]);

  if (!permission) {
    return <View style={styles.root} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.root}>
        <SafeAreaView style={styles.permissionWrap}>
          <Text style={styles.permissionTitle}>Camera access</Text>
          <Text style={styles.permissionBody}>
            AuraLens needs your camera to capture a portrait. Nothing leaves your device — analysis
            happens locally.
          </Text>
          <PrimaryButton label="Allow camera" onPress={requestPermission} />
          <Pressable onPress={() => router.back()} style={styles.backLink}>
            <Text style={styles.backLinkText}>Not now</Text>
          </Pressable>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFill}
        facing="front"
        autofocus="on"
      />

      {/* Composition guide — a soft circular target tells the user where to land */}
      <View style={styles.guideWrap} pointerEvents="none">
        <View style={styles.guideRing} />
        <Text style={styles.guideText}>FRAME YOUR FACE WITHIN THE CIRCLE</Text>
      </View>

      <SafeAreaView style={styles.controls} edges={["top", "bottom"]}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={16}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
          <Text style={styles.topLabel}>CAPTURE</Text>
          <View style={{ width: 60 }} />
        </View>

        <View style={styles.shutterRow}>
          <Pressable
            onPress={capture}
            disabled={busy}
            style={({ pressed }) => [styles.shutter, pressed && styles.shutterPressed]}
            accessibilityRole="button"
            accessibilityLabel="Capture photo"
          >
            <View style={styles.shutterInner} />
          </Pressable>
          <Text style={styles.shutterHelp}>Hold still — neutral or natural expression</Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: palette.ink900 },
  guideWrap: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 40,
  },
  guideRing: {
    width: 260,
    height: 320,
    borderRadius: 160,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.45)",
    borderStyle: "dashed",
  },
  guideText: {
    ...typography.caption,
    color: "rgba(255,255,255,0.55)",
    marginTop: spacing.lg,
    letterSpacing: 2,
  },
  controls: { flex: 1, justifyContent: "space-between", paddingHorizontal: spacing.xl },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.sm,
  },
  cancel: { ...typography.body, color: palette.text },
  topLabel: {
    ...typography.sectionLabel,
    color: "rgba(255,255,255,0.7)",
  },
  shutterRow: { alignItems: "center", paddingBottom: spacing.lg, gap: spacing.md },
  shutter: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  shutterPressed: { transform: [{ scale: 0.96 }] },
  shutterInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: palette.text,
  },
  shutterHelp: {
    ...typography.caption,
    color: "rgba(255,255,255,0.7)",
  },
  permissionWrap: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: "center",
    gap: spacing.lg,
  },
  permissionTitle: { ...typography.title, color: palette.text },
  permissionBody: { ...typography.body, color: palette.textMuted },
  backLink: { alignSelf: "center", padding: spacing.md },
  backLinkText: { ...typography.body, color: palette.textMuted },
});
