import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OrderButton, orderStyles } from '../components/OrderScreenParts';
import { Pressable } from '../components/pressable';
import { MAX_PROFILE_NAME_LENGTH, normalizeNewProfileName } from '../orders/orderLogic';
import { COLORS, LAYOUT } from '../theme/tokens';

type AccountScreenProps = {
  profileName: string;
  orderCount: number;
  favoriteCount: number;
  storageStatus: 'loading' | 'ready' | 'error';
  onRetry: () => void;
  onSaveProfileName: (name: string) => Promise<boolean>;
  onOpenOrders: () => void;
  onOpenFavorites: () => void;
  user: { id: string; username: string } | null;
  accountStatus: 'loading' | 'guest' | 'signed-in';
  accountBusy: boolean;
  restorePending: boolean;
  onRetrySession: () => void;
  onOpenAuth: () => void;
  onSignOut: () => void;
  addressCount: number;
  onOpenAddresses: () => void;
  active: boolean;
};

export default function AccountScreen({
  profileName, orderCount, favoriteCount, storageStatus, onRetry, onSaveProfileName, onOpenOrders, onOpenFavorites,
  user, accountStatus, accountBusy, restorePending, onRetrySession, onOpenAuth,
  onSignOut, addressCount, onOpenAddresses, active,
}: AccountScreenProps) {
  const insets = useSafeAreaInsets();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<'saved' | 'failed' | 'invalid' | null>(null);
  const savingRef = useRef(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const dockPadding = Math.max(LAYOUT.floatingDockClearance, LAYOUT.floatingDockHeight + insets.bottom + 24);
  const name = profileName || user?.username || '访客';
  const identity = user ? (profileName ? `账号 ${user.username}` : '已登录') : (profileName ? '访客身份' : null);
  const accountDisabled = accountBusy || accountStatus === 'loading' || saving;

  useEffect(() => {
    if (!active && !saving) {
      setEditing(false);
      setDraft('');
      setFeedback(null);
    }
  }, [active, saving]);

  function beginEditing() {
    setDraft(profileName);
    setFeedback(null);
    setEditing(true);
    scrollRef.current?.scrollTo({ y: 0 });
  }

  function cancelEditing() {
    if (savingRef.current) return;
    Keyboard.dismiss();
    setEditing(false);
    setFeedback(null);
  }

  async function saveNickname() {
    if (savingRef.current || accountBusy || storageStatus !== 'ready') return;
    const nickname = normalizeNewProfileName(draft);
    if (nickname === null) {
      setFeedback('invalid');
      return;
    }
    savingRef.current = true;
    setSaving(true);
    setFeedback(null);
    try {
      if (await onSaveProfileName(nickname)) {
        Keyboard.dismiss();
        setEditing(false);
        setFeedback('saved');
      } else {
        setFeedback('failed');
      }
    } catch {
      setFeedback('failed');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <View style={orderStyles.screen}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>我的</Text>
      </View>
      <ScrollView
        ref={scrollRef}
        style={orderStyles.scroll}
        contentContainerStyle={[orderStyles.content, { paddingBottom: dockPadding }]}
        keyboardShouldPersistTaps="handled"
      >
        {accountStatus === 'loading' && (
          <Text accessibilityLiveRegion="polite" style={orderStyles.supporting}>正在恢复登录状态…</Text>
        )}
        {restorePending && accountStatus !== 'loading' && (
          <View style={[orderStyles.panel, styles.feedbackPanel]}>
            <Text accessibilityLiveRegion="polite" style={orderStyles.supporting}>暂时无法恢复上次登录。</Text>
            <OrderButton label="重试恢复登录" onPress={onRetrySession} disabled={accountDisabled} secondary />
            <OrderButton label="清除上次登录" onPress={onSignOut} disabled={accountDisabled} secondary />
          </View>
        )}
        {storageStatus === 'loading' && accountStatus !== 'loading' && (
          <Text accessibilityLiveRegion="polite" style={orderStyles.supporting}>正在读取本机资料…</Text>
        )}
        {storageStatus === 'error' && (
          <View style={[orderStyles.panel, styles.feedbackPanel]}>
            <Text accessibilityRole="header" style={orderStyles.heading}>暂时无法读取本机资料</Text>
            <OrderButton label="重新读取" onPress={onRetry} />
          </View>
        )}
        {accountStatus !== 'loading' && (
          <>
            <View style={styles.identity}>
              {editing ? (
                <>
                  <Text accessibilityRole="header" style={styles.nickname}>编辑昵称</Text>
                  <TextInput
                    accessibilityLabel="昵称"
                    autoFocus
                    editable={!saving}
                    maxLength={MAX_PROFILE_NAME_LENGTH}
                    onChangeText={(value) => {
                      setDraft(value);
                      setFeedback(null);
                    }}
                    onSubmitEditing={() => void saveNickname()}
                    placeholder="输入昵称"
                    placeholderTextColor={COLORS.darkTextSecondary}
                    returnKeyType="done"
                    style={styles.input}
                    value={draft}
                  />
                  <Text style={styles.identityNote}>
                    {user ? '留空时显示用户名。' : '留空时显示访客。'}
                  </Text>
                  {feedback === 'failed' && (
                    <Text accessibilityLiveRegion="polite" style={styles.identityNote}>
                      昵称保存失败，请重试。
                    </Text>
                  )}
                  {feedback === 'invalid' && (
                    <Text accessibilityLiveRegion="polite" style={styles.identityNote}>
                      请输入单行昵称，最多 {MAX_PROFILE_NAME_LENGTH} 个字符。
                    </Text>
                  )}
                  <View style={styles.formActions}>
                    <View style={styles.formAction}>
                      <OrderButton label="取消" onPress={cancelEditing} disabled={saving} secondary />
                    </View>
                    <View style={styles.formAction}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ busy: saving, disabled: saving }}
                        disabled={saving}
                        onPress={() => void saveNickname()}
                        style={[orderStyles.button, styles.saveButton, saving && styles.savingButton]}
                      >
                        <Text style={[
                          orderStyles.buttonLabel,
                          orderStyles.secondaryLabel,
                          saving && styles.identityNote,
                        ]}>
                          {saving ? '正在保存…' : '保存昵称'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                </>
              ) : (
                <>
                  <View style={styles.identityRow}>
                    <View importantForAccessibility="no-hide-descendants" style={styles.avatar}>
                      <Text style={styles.initial}>{Array.from(name)[0]}</Text>
                    </View>
                    <View style={styles.identityName}>
                      <Text accessibilityRole="header" style={styles.nickname}>{name}</Text>
                      {identity && <Text style={styles.identityNote}>{identity}</Text>}
                    </View>
                  </View>
                  <View style={styles.formActions}>
                    {storageStatus === 'ready' && (
                      <Pressable accessibilityRole="button" onPress={beginEditing} disabled={accountDisabled} style={styles.editButton}>
                        <Text style={styles.editLabel}>{profileName ? '编辑昵称' : '设置昵称'}</Text>
                      </Pressable>
                    )}
                    <Pressable
                      accessibilityRole="button" onPress={user ? onSignOut : onOpenAuth}
                      disabled={accountDisabled} style={[styles.editButton, !user && styles.authButton]}
                    >
                      <Text style={[styles.editLabel, !user && styles.authLabel]}>
                        {accountBusy ? '正在处理…' : user ? '退出登录' : '登录或注册'}
                      </Text>
                    </Pressable>
                  </View>
                </>
              )}
            </View>
            {feedback === 'saved' && (
              <Text accessibilityLiveRegion="polite" style={orderStyles.supporting}>昵称已保存</Text>
            )}

            {storageStatus === 'ready' && !editing && (
              <>
                <View style={orderStyles.panel}>
                  <AccountRow
                    title="我的收藏" detail={favoriteCount > 0 ? `${favoriteCount} 款已收藏` : '找回喜欢的款式，再次试戴'}
                    disabled={accountDisabled} onPress={onOpenFavorites}
                  />
                  <View style={styles.menuDivider} />
                  <AccountRow
                    title="我的订单" detail={orderCount > 0 ? `${orderCount} 笔模拟订单` : '暂无订单'}
                    disabled={accountDisabled} onPress={onOpenOrders}
                  />
                  <View style={styles.menuDivider} />
                  <AccountRow
                    title="收货地址" detail={addressCount > 0 ? `${addressCount} 条常用地址` : '添加可用于模拟下单的地址'}
                    disabled={accountDisabled} onPress={onOpenAddresses}
                  />
                </View>
                <Text style={orderStyles.supporting}>
                  {user ? '昵称、收藏、地址和订单保存在本机，并与当前账号关联。' : '访客的昵称、收藏、地址和订单保存在本机。'}
                </Text>
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function AccountRow({ title, detail, disabled, onPress }: {
  title: string;
  detail: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={`${title}，${detail}`}
      accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={[styles.ordersRow, disabled && orderStyles.disabled]}
    >
      <View style={styles.ordersCopy}>
        <Text style={orderStyles.heading}>{title}</Text>
        <Text style={orderStyles.supporting}>{detail}</Text>
      </View>
      <Text importantForAccessibility="no" style={styles.chevron}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  title: {
    color: COLORS.lightTextPrimary,
    fontWeight: '800',
    fontSize: 24,
  },
  identity: {
    backgroundColor: COLORS.darkStageBg,
    borderRadius: LAYOUT.radiusCard,
    padding: 20,
    gap: 12,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  identityName: {
    flex: 1,
    gap: 3,
  },
  avatar: {
    minWidth: 56,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    backgroundColor: COLORS.darkAccentSurface,
    borderWidth: 1,
    borderColor: COLORS.darkCardBorder,
    borderRadius: LAYOUT.radiusPill,
  },
  initial: {
    color: COLORS.darkAccent,
    fontSize: 22,
    fontWeight: '800',
  },
  nickname: {
    flexShrink: 1,
    color: COLORS.darkTextPrimary,
    fontSize: 23,
    fontWeight: '800',
  },
  identityNote: {
    color: COLORS.darkTextSecondary,
    fontSize: 14,
  },
  editButton: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    minHeight: LAYOUT.minTouchTarget,
    backgroundColor: COLORS.darkAccentSurface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: LAYOUT.radiusButton,
  },
  editLabel: {
    color: COLORS.darkAccent,
    fontSize: 15,
    fontWeight: '800',
  },
  authButton: {
    backgroundColor: COLORS.darkAccent,
  },
  authLabel: {
    color: COLORS.darkStageBg,
  },
  input: {
    minHeight: LAYOUT.minTouchTarget,
    borderColor: COLORS.darkAccent,
    borderWidth: 1,
    backgroundColor: COLORS.darkCardBg,
    borderRadius: LAYOUT.radiusButton,
    color: COLORS.darkTextPrimary,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  formActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  formAction: {
    flexBasis: 100,
    flexGrow: 1,
  },
  saveButton: {
    backgroundColor: COLORS.darkAccent,
  },
  savingButton: {
    backgroundColor: COLORS.darkAccentSurface,
  },
  feedbackPanel: {
    padding: 16,
    gap: 12,
  },
  ordersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: LAYOUT.minTouchTarget,
    justifyContent: 'space-between',
    padding: 16,
    gap: 10,
  },
  ordersCopy: {
    flex: 1,
    gap: 4,
  },
  menuDivider: {
    marginHorizontal: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.lightCardBorder,
  },
  chevron: {
    color: COLORS.lightAccentWarm,
    fontSize: 24,
  },
});
