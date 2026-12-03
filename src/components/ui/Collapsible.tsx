import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useSharedValue, withTiming,
} from 'react-native-reanimated';

import { useAppReducedMotion } from '../../theme/motion';
import { MOTION } from '../../theme/tokens';

type CollapsibleProps = {
  open: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export default function Collapsible({ open, children, style }: CollapsibleProps) {
  const reducedMotion = useAppReducedMotion();
  const [contentHeight, setContentHeight] = useState(0);
  const height = useSharedValue(0);

  useEffect(() => {
    if (!contentHeight) return;
    const target = open ? contentHeight : 0;
    height.value = reducedMotion
      ? target
      : withTiming(target, { duration: MOTION.base, easing: Easing.out(Easing.cubic) });
  }, [contentHeight, height, open, reducedMotion]);

  const animatedStyle = useAnimatedStyle(() => ({ height: height.value }));

  return (
    <View
      style={[styles.clip, style]}
      pointerEvents={open ? 'auto' : 'none'}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      accessibilityElementsHidden={!open}
    >
      <Animated.View style={animatedStyle}>
        <View
          style={styles.measure}
          onLayout={({ nativeEvent }) => {
            const next = Math.ceil(nativeEvent.layout.height);
            if (next > 0 && next !== contentHeight) setContentHeight(next);
          }}
        >
          {children}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  measure: { position: 'absolute', left: 0, right: 0, top: 0 },
});