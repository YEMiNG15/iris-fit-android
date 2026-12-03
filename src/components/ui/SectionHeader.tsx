import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import AppLineIcon from '../AppLineIcon';
import { Pressable } from '../pressable';
import { COLORS, CONTROL, SPACE, TYPE } from '../../theme/tokens';

type SectionHeaderProps = {
  title: string;
  count?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
};

export default function SectionHeader({
  title, count, actionLabel, onAction, style,
}: SectionHeaderProps) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={styles.title}>{title}</Text>
        {count && <Text style={styles.count}>{count}</Text>}
      </View>
      {actionLabel && onAction && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={styles.action}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
          <AppLineIcon name="chevron-right" color={COLORS.inkMuted} size={14} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACE.sm,
    minHeight: CONTROL.touch,
  },
  titleRow: { flex: 1, flexDirection: 'row', alignItems: 'baseline', gap: SPACE.sm },
  title: { ...TYPE.section, color: COLORS.ink, flexShrink: 1 },
  count: { ...TYPE.caption, color: COLORS.inkMuted },
  action: {
    minHeight: CONTROL.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACE.xs,
  },
  actionText: { ...TYPE.caption, color: COLORS.inkMuted },
});