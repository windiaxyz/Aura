import { LinearGradient } from "expo-linear-gradient";
import React, { useEffect, useState } from "react";
import { Image, type LayoutChangeEvent, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { motion, palette } from "@/theme/theme";

interface Props {
  imageUri: string;
}

/**
 * The capture-to-result transitional state. A vertical scanline glides over
 * the photo with a soft trailing bloom; meanwhile a faint pulse breathes
 * around the perimeter. Designed to read as analysis without screaming
 * "loading screen".
 */
export function ScanAnimation({ imageUri }: Props) {
  const scan = useSharedValue(0);
  const pulse = useSharedValue(0);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    scan.value = withRepeat(
      withTiming(1, { duration: motion.scan, easing: Easing.inOut(Easing.cubic) }),
      -1,
      true,
    );
    pulse.value = withRepeat(
      withTiming(1, { duration: motion.scan * 0.75, easing: Easing.inOut(Easing.quad) }),
      -1,
      true,
    );
  }, [scan, pulse]);

  const scanlineHeight = 80;
  const scanStyle = useAnimatedStyle(() => {
    const range = Math.max(0, height - scanlineHeight);
    return {
      transform: [{ translateY: scan.value * range }],
      opacity: 0.55 + scan.value * 0.4,
    };
  });

  const pulseStyle = useAnimatedStyle(() => ({
    opacity: 0.18 + pulse.value * 0.22,
  }));

  const onLayout = (e: LayoutChangeEvent) => setHeight(e.nativeEvent.layout.height);

  return (
    <View style={styles.container} onLayout={onLayout}>
      <Image source={{ uri: imageUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />

      <Animated.View style={[styles.pulse, pulseStyle]} pointerEvents="none">
        <LinearGradient
          colors={["transparent", "rgba(255,255,255,0.05)", "transparent"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <Animated.View style={[styles.scanline, { height: scanlineHeight }, scanStyle]} pointerEvents="none">
        <LinearGradient
          colors={[
            "transparent",
            "rgba(242,193,78,0.35)",
            "rgba(242,193,78,0.95)",
            "rgba(242,193,78,0.35)",
            "transparent",
          ]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>

      <View style={styles.vignette} pointerEvents="none" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: palette.ink900,
    overflow: "hidden",
  },
  scanline: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
  },
  pulse: {
    ...StyleSheet.absoluteFillObject,
  },
  vignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "transparent",
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 60,
    shadowOffset: { width: 0, height: 0 },
  },
});
