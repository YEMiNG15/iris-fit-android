import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator, Keyboard, Modal, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppLineIcon from '../components/AppLineIcon';
import { Pressable } from '../components/pressable';
import { MAX_PROFILE_NAME_LENGTH, normalizeNewProfileName } from '../orders/orderLogic';
import { ACCOUNT_COLORS, COLORS, LAYOUT } from '../theme/tokens';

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
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [restoreNoticeHidden, setRestoreNoticeHidden] = useState(false);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<'saved' | 'failed' | 'invalid' | null>(null);
  const savingRef = useRef(false);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const dockPadding = Math.max(LAYOUT.floatingDockClearance, LAYOUT.floatingDockHeight + insets.bottom + 24);
  const loading = accountStatus === 'loading';
  const profileReady = !loading && storageStatus === 'ready';
  const accountDisabled = accountBusy || loading || saving;
  const canOpenSettings = !accountDisabled && !editing && (profileReady || user !== null || restorePending);
  const name = profileName || user?.username || '访客用户';
  const identity = user ? (profileName ? `账号 ${user.username}` : '已登录') : (profileName ? '访客身份' : null);
  const nicknameAction = profileName ? '编辑昵称' : '设置昵称';

  useEffect(() => {
    if (!active && !saving) {
      setEditing(false);
      setSettingsOpen(false);
      setDraft('');
      setFeedback(null);
    }
  }, [active, saving]);

  useEffect(() => {
    if (!restorePending) setRestoreNoticeHidden(false);
  }, [restorePending]);

  function beginEditing() {
    if (accountDisabled || !profileReady) return;
    setSettingsOpen(false);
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

  function retryRestore() {
    if (accountDisabled) return;
    setSettingsOpen(false);
    setRestoreNoticeHidden(false);
    onRetrySession();
  }

  function confirmSessionRemoval() {
    if (accountDisabled) return;
    setSettingsOpen(false);
    onSignOut();
  }

  async function saveNickname() {
    if (savingRef.current || accountDisabled || !profileReady) return;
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
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text accessibilityRole="header" style={styles.title}>我的</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="账号设置"
          accessibilityState={{ disabled: !canOpenSettings, expanded: settingsOpen }}
          disabled={!canOpenSettings}
          onPress={() => setSettingsOpen(true)}
          style={[styles.settingsButton, !canOpenSettings && styles.disabled]}
        >
          <AppLineIcon name="settings" color={ACCOUNT_COLORS.ink} size={23} />
        </Pressable>
      </View>

      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: dockPadding }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.profileCard}>
          {loading ? (
            <View style={styles.profileRow}>
              <ActivityIndicator color={ACCOUNT_COLORS.gold} />
              <Text accessibilityLiveRegion="polite" style={styles.profileDetail}>正在恢复登录状态…</Text>
            </View>
          ) : editing ? (
            <>
              <Text accessibilityRole="header" style={styles.profileName}>编辑昵称</Text>
              <TextInput
                accessibilityLabel="昵称"
                autoFocus
                editable={!accountDisabled}
                maxLength={MAX_PROFILE_NAME_LENGTH}
                onChangeText={(value) => {
                  setDraft(value);
                  setFeedback(null);
                }}
                onSubmitEditing={() => void saveNickname()}
                placeholder="输入昵称"
                placeholderTextColor={ACCOUNT_COLORS.mutedOnDark}
                returnKeyType="done"
                style={styles.input}
                value={draft}
              />
              <Text style={styles.profileDetail}>
                {user ? '留空时显示用户名。' : '留空时显示访客。'}
              </Text>
              {feedback === 'failed' && (
                <Text accessibilityLiveRegion="polite" style={styles.formFeedback}>昵称保存失败，请重试。</Text>
              )}
              {feedback === 'invalid' && (
                <Text accessibilityLiveRegion="polite" style={styles.formFeedback}>
                  请输入单行昵称，最多 {MAX_PROFILE_NAME_LENGTH} 个字符。
                </Text>
              )}
              <View style={styles.profileActions}>
                <ProfileButton label="取消" onPress={cancelEditing} disabled={saving} />
                <ProfileButton
                  label={saving ? '正在保存…' : '保存昵称'}
                  onPress={() => void saveNickname()}
                  disabled={accountDisabled || !profileReady}
                  busy={saving}
                  primary
                />
              </View>
            </>
          ) : (
            <>
              <View style={styles.profileRow}>
                <View style={styles.profileIcon}>
                  <AppLineIcon name="user" color={ACCOUNT_COLORS.gold} size={21} />
                </View>
                <View style={styles.profileCopy}>
                  <Text accessibilityRole="header" style={styles.profileName}>{name}</Text>
                  {identity && <Text style={styles.profileDetail}>{identity}</Text>}
                </View>
              </View>
              {(!user || profileReady) && (
                <View style={[styles.profileActions, user && styles.signedInActions]}>
                  {!user && (
                    <ProfileButton
                      label={accountBusy ? '正在处理…' : '登录或注册'}
                      onPress={onOpenAuth}
                      disabled={accountDisabled}
                      busy={accountBusy}
                      primary
                    />
                  )}
                  {profileReady && (
                    <ProfileButton label={nicknameAction} onPress={beginEditing} disabled={accountDisabled} />
                  )}
                </View>
              )}
            </>
          )}
        </View>

        {restorePending && !loading && !editing && !restoreNoticeHidden && (
          <View style={styles.restoreNotice}>
            <AppLineIcon name="info" color={ACCOUNT_COLORS.accentText} size={17} />
            <Text accessibilityLiveRegion="polite" style={styles.restoreText}>暂时无法恢复上次登录</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="重试恢复登录"
              accessibilityState={{ disabled: accountDisabled, busy: accountBusy }}
              disabled={accountDisabled}
              onPress={retryRestore}
              style={[styles.noticeAction, accountDisabled && styles.disabled]}
            >
              <Text style={styles.noticeActionLabel}>{accountBusy ? '恢复中…' : '重试'}</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="隐藏登录提示"
              onPress={() => setRestoreNoticeHidden(true)}
              style={styles.dismissNotice}
            >
              <AppLineIcon name="close" color={ACCOUNT_COLORS.accentText} size={16} />
            </Pressable>
          </View>
        )}

        {storageStatus === 'loading' && !loading && (
          <Text accessibilityLiveRegion="polite" style={styles.secondary}>正在读取本机资料…</Text>
        )}
        {storageStatus === 'error' && (
          <View style={styles.storageNotice}>
            <Text accessibilityLiveRegion="polite" style={styles.restoreText}>暂时无法读取本机资料</Text>
            <Pressable accessibilityRole="button" onPress={onRetry} style={styles.noticeAction}>
              <Text style={styles.noticeActionLabel}>重新读取</Text>
            </Pressable>
          </View>
        )}
        {feedback === 'saved' && (
          <Text accessibilityLiveRegion="polite" style={styles.secondary}>昵称已保存</Text>
        )}

        {profileReady && !editing && (
          <>
            <View style={styles.services}>
              <Text accessibilityRole="header" style={styles.serviceHeading}>我的服务</Text>
              <View style={styles.serviceCard}>
                <AccountRow
                  icon="heart" title="我的收藏" detail={favoriteCount > 0 ? `${favoriteCount} 款已收藏` : '找回喜欢的款式'}
                  disabled={accountDisabled} onPress={onOpenFavorites}
                />
                <View style={styles.menuDivider} />
                <AccountRow
                  icon="bag" title="我的订单" detail={orderCount > 0 ? `${orderCount} 笔模拟订单` : '暂无模拟订单'}
                  disabled={accountDisabled} onPress={onOpenOrders}
                />
                <View style={styles.menuDivider} />
                <AccountRow
                  icon="pin" title="收货地址" detail={addressCount > 0 ? `${addressCount} 条常用地址` : '管理收货信息'}
                  disabled={accountDisabled} onPress={onOpenAddresses}
                />
              </View>
            </View>
            <View style={styles.privacyLine}>
              <AppLineIcon name="shield" color={ACCOUNT_COLORS.mutedText} size={15} />
              <Text style={styles.secondary}>
                {user ? '此账号的购物资料仅保存在当前设备' : '访客的购物资料仅保存在当前设备'}
              </Text>
            </View>
          </>
        )}
      </ScrollView>

      <Modal
        animationType="fade"
        transparent
        visible={active && settingsOpen}
        onRequestClose={() => setSettingsOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            accessibilityViewIsModal
            style={[styles.settingsSheet, {
              paddingBottom: Math.max(16, insets.bottom),
              marginTop: insets.top + 12,
            }]}
          >
            <View style={styles.sheetHeader}>
              <Text accessibilityRole="header" style={styles.settingsTitle}>账号设置</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="关闭账号设置"
                onPress={() => setSettingsOpen(false)}
                style={styles.settingsButton}
              >
                <AppLineIcon name="close" color={ACCOUNT_COLORS.ink} size={21} />
              </Pressable>
            </View>
            <ScrollView style={styles.sheetScroll} keyboardShouldPersistTaps="handled">
              {profileReady && (
                <SettingsAction label={nicknameAction} onPress={beginEditing} disabled={accountDisabled} />
              )}
              {restorePending && !user && (
                <>
                  <SettingsAction label="重试恢复登录" onPress={retryRestore} disabled={accountDisabled} />
                  <SettingsAction
                    label="清除上次登录" onPress={confirmSessionRemoval} disabled={accountDisabled} destructive
                  />
                </>
              )}
              {user && (
                <SettingsAction label="退出登录" onPress={confirmSessionRemoval} disabled={accountDisabled} destructive />
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function ProfileButton({ label, onPress, disabled, primary, busy }: {
  label: string;
  onPress: () => void;
  disabled: boolean;
  primary?: boolean;
  busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled, busy }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.profileButton, primary && styles.primaryButton, disabled && styles.disabled]}
    >
      <Text style={[styles.profileButtonLabel, primary && styles.primaryLabel]}>{label}</Text>
    </Pressable>
  );
}

function AccountRow({ icon, title, detail, disabled, onPress }: {
  icon: 'heart' | 'bag' | 'pin';
  title: string;
  detail: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}，${detail}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.serviceRow, disabled && styles.disabled]}
    >
      <AppLineIcon name={icon} color={ACCOUNT_COLORS.accentText} size={23} />
      <View style={styles.serviceCopy}>
        <Text style={styles.serviceName}>{title}</Text>
        <Text style={styles.secondary}>{detail}</Text>
      </View>
      <AppLineIcon name="chevron-right" color={ACCOUNT_COLORS.mutedText} size={16} />
    </Pressable>
  );
}

function SettingsAction({ label, onPress, disabled, destructive }: {
  label: string;
  onPress: () => void;
  disabled: boolean;
  destructive?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[styles.settingsAction, disabled && styles.disabled]}
    >
      <Text style={[styles.serviceName, destructive && styles.destructive]}>{label}</Text>
      <AppLineIcon name="chevron-right" color={ACCOUNT_COLORS.mutedText} size={16} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: ACCOUNT_COLORS.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 16, paddingTop: 4, gap: 12 },
  header: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 16,
    paddingRight: 8,
    paddingVertical: 4,
  },
  title: { color: ACCOUNT_COLORS.ink, fontSize: 26, fontWeight: '800' },
  settingsButton: {
    minWidth: LAYOUT.minTouchTarget,
    minHeight: LAYOUT.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  profileCard: {
    padding: 16,
    borderRadius: 18,
    backgroundColor: ACCOUNT_COLORS.ink,
    gap: 14,
  },
  profileRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 },
  profileIcon: {
    width: 43,
    height: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: ACCOUNT_COLORS.darkOutline,
    backgroundColor: COLORS.darkAccentSurface,
  },
  profileCopy: { flex: 1, gap: 3 },
  profileName: { color: ACCOUNT_COLORS.onDark, fontSize: 22, fontWeight: '800' },
  profileDetail: { color: ACCOUNT_COLORS.mutedOnDark, fontSize: 13, lineHeight: 19 },
  profileActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  signedInActions: { alignSelf: 'flex-start' },
  profileButton: {
    flexBasis: 108,
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: LAYOUT.minTouchTarget,
    borderWidth: 1,
    borderColor: ACCOUNT_COLORS.darkOutline,
    borderRadius: 12,
    paddingVertical: 9,
    paddingHorizontal: 12,
  },
  primaryButton: { backgroundColor: ACCOUNT_COLORS.gold, borderColor: ACCOUNT_COLORS.gold, flexGrow: 1.6 },
  profileButtonLabel: { color: ACCOUNT_COLORS.gold, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  primaryLabel: { color: ACCOUNT_COLORS.ink },
  input: {
    minHeight: LAYOUT.minTouchTarget,
    borderColor: ACCOUNT_COLORS.gold,
    borderWidth: 1,
    borderRadius: 12,
    color: ACCOUNT_COLORS.onDark,
    fontSize: 16,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  formFeedback: { color: ACCOUNT_COLORS.gold, fontSize: 13, lineHeight: 19 },
  restoreNotice: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 7,
    backgroundColor: ACCOUNT_COLORS.noticeBg,
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 3,
  },
  storageNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: ACCOUNT_COLORS.surface,
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
  },
  restoreText: {
    flexBasis: 102,
    flexGrow: 1,
    color: ACCOUNT_COLORS.ink,
    fontSize: 13,
    lineHeight: 19,
    paddingVertical: 7,
  },
  noticeAction: {
    minWidth: LAYOUT.minTouchTarget,
    minHeight: LAYOUT.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    flexShrink: 1,
  },
  noticeActionLabel: { color: ACCOUNT_COLORS.accentText, fontSize: 13, fontWeight: '700' },
  dismissNotice: {
    width: LAYOUT.minTouchTarget,
    minHeight: LAYOUT.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondary: { color: ACCOUNT_COLORS.mutedText, fontSize: 13, lineHeight: 19, flexShrink: 1 },
  services: { gap: 8 },
  serviceHeading: { color: ACCOUNT_COLORS.mutedText, fontSize: 13, fontWeight: '700', marginLeft: 3 },
  serviceCard: {
    borderRadius: 16,
    backgroundColor: ACCOUNT_COLORS.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: ACCOUNT_COLORS.outline,
  },
  serviceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 60,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  serviceCopy: { flex: 1, gap: 2 },
  serviceName: { color: ACCOUNT_COLORS.ink, fontSize: 16, fontWeight: '700', flexShrink: 1 },
  menuDivider: { marginLeft: 49, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: ACCOUNT_COLORS.outline },
  privacyLine: { flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center', paddingTop: 2 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(28,27,24,0.48)' },
  settingsSheet: {
    flexShrink: 1,
    gap: 4,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 16,
    paddingTop: 10,
    backgroundColor: ACCOUNT_COLORS.surface,
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  settingsTitle: { flexShrink: 1, color: ACCOUNT_COLORS.ink, fontSize: 20, fontWeight: '800' },
  sheetScroll: { flexGrow: 0, flexShrink: 1 },
  settingsAction: {
    minHeight: LAYOUT.minTouchTarget,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: ACCOUNT_COLORS.outline,
    paddingVertical: 9,
  },
  destructive: { color: COLORS.dangerText },
  disabled: { opacity: 0.6 },
});
