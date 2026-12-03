import { ImpactFeedbackStyle, impactAsync } from 'expo-haptics';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { AppTab } from '../navigation';
import { ACCOUNT_COLORS, LAYOUT } from '../theme/tokens';
import AppLineIcon from './AppLineIcon';

type BottomTabBarProps = {
  activeTab: AppTab;
  cartCount: number;
  disabled?: boolean;
  onSelectTab: (tab: AppTab) => void;
};

const TABS = [
  { id: 'shop', label: '商城', icon: 'shop' },
  { id: 'cart', label: '购物车', icon: 'cart' },
  { id: 'account', label: '我的', icon: 'user' },
] as const;

export default function BottomTabBar({ activeTab, cartCount, disabled, onSelectTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const startInset = I18nManager.isRTL ? insets.right : insets.left;
  const endInset = I18nManager.isRTL ? insets.left : insets.right;
  const badgeText = cartCount > 99 ? '99+' : String(cartCount);
  const badgeWidth = cartCount > 99 ? 32 : cartCount >= 10 ? 24 : 16;

  function handlePress(tab: AppTab) {
    if (tab !== activeTab) {
      void impactAsync(ImpactFeedbackStyle.Light).catch(() => {});
    }
    onSelectTab(tab);
  }

  return (
    <View
      pointerEvents="box-none"
      style={[styles.dockAnchor, {
        paddingStart: 16 + startInset,
        paddingEnd: 16 + endInset,
        paddingBottom: Math.max(12, insets.bottom + 4),
      }]}
    >
      <View accessibilityRole="tablist" style={styles.dockShell}>
        {TABS.map((tab) => {
          const selected = activeTab === tab.id;
          const hasBadge = tab.id === 'cart' && cartCount > 0;

          return (
            <Pressable
              key={tab.id}
              accessibilityRole="tab"
              accessibilityState={{ selected, disabled }}
              accessibilityLabel={hasBadge ? `${tab.label}，当前 ${cartCount} 件商品` : tab.label}
              disabled={disabled}
              onPress={() => handlePress(tab.id)}
              style={({ pressed }) => [
                styles.tab,
                selected && styles.tabSelected,
                pressed && (selected ? styles.selectedPressed : styles.tabPressed),
                disabled && styles.tabDisabled,
              ]}
            >
              <View style={styles.iconSlot} pointerEvents="none" importantForAccessibility="no-hide-descendants">
                <AppLineIcon name={tab.icon} color={selected ? ACCOUNT_COLORS.gold : ACCOUNT_COLORS.mutedText} size={22} />
                {hasBadge && (
                  <View style={[styles.badge, { width: badgeWidth }, selected && styles.badgeSelected]}>
                    <Text style={styles.badgeText} maxFontSizeMultiplier={1.4} numberOfLines={1}>{badgeText}</Text>
                  </View>
                )}
              </View>
              <Text style={[styles.label, selected && styles.labelSelected]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockAnchor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 30,
  },
  dockShell: {
    width: '100%',
    maxWidth: 460,
    minHeight: LAYOUT.floatingDockHeight,
    flexDirection: 'row',
    gap: 4,
    backgroundColor: ACCOUNT_COLORS.surface,
    borderRadius: 19,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: ACCOUNT_COLORS.outline,
    padding: 6,
    elevation: 2,
  },
  tab: {
    flex: 1,
    minHeight: LAYOUT.minTouchTarget,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 5,
    paddingVertical: 7,
  },
  tabSelected: {
    backgroundColor: ACCOUNT_COLORS.ink,
  },
  tabPressed: {
    backgroundColor: ACCOUNT_COLORS.soft,
  },
  selectedPressed: {
    backgroundColor: ACCOUNT_COLORS.darkOutline,
  },
  tabDisabled: {
    opacity: 0.6,
  },
  iconSlot: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    color: ACCOUNT_COLORS.mutedText,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    includeFontPadding: false,
  },
  labelSelected: {
    color: ACCOUNT_COLORS.gold,
    fontWeight: '700',
  },
  badge: {
    position: 'absolute',
    top: -4,
    start: 16,
    minHeight: 16,
    paddingHorizontal: 2,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: ACCOUNT_COLORS.soft,
  },
  badgeSelected: {
    backgroundColor: ACCOUNT_COLORS.gold,
  },
  badgeText: {
    color: ACCOUNT_COLORS.ink,
    fontSize: 10,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    includeFontPadding: false,
  },
});
