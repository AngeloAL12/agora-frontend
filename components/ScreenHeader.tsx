import * as Haptics from 'expo-haptics';
import { colors, typography } from '@/constants/theme';
import { useNotificationsContext } from '@/context/NotificationsContext';
import { NotificationsModal } from '@/components/NotificationsModal';
import { Ionicons } from '@expo/vector-icons';
import { Image as ExpoImage } from 'expo-image';
import { router } from 'expo-router';
import React, { ReactNode, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

interface ScreenHeaderProps {
  title?: string;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
  searchInput?: ReactNode;
  showNotificationBell?: boolean;
  onNotificationPress?: () => void;
  align?: 'left' | 'center';
  variant?: 'primary' | 'white';
  containerStyle?: any;
  titleStyle?: any;
  showBackButton?: boolean;
  backButtonColor?: string;
  backButtonPosition?: 'left' | 'right';
  // Total height, including the top safe area. The content is centered.
  height?: number;
  // Extends the background under the side insets when the screen pads them.
  extendToEdges?: boolean;
}

export const ScreenHeader = ({
  title,
  leftAction,
  rightAction,
  searchInput,
  showNotificationBell = false,
  onNotificationPress,
  align = 'center',
  containerStyle,
  titleStyle,
  variant = 'primary',
  showBackButton = false,
  backButtonColor = colors.black,
  backButtonPosition = 'left',
  height,
  extendToEdges = false,
}: ScreenHeaderProps) => {
  const insets = useSafeAreaInsets();
  const [modalVisible, setModalVisible] = useState(false);
  const { notifications, loading, markRead } = useNotificationsContext();

  const isWhite = variant === 'white';
  const bgColor = isWhite ? colors.white : colors.bluePrimary;
  const textColor = isWhite ? '#192A56' : colors.white;

  // When only a notification bell / rightAction exists (no title, no leftAction)
  // AND a searchInput is also provided, suppress the separate title row so the
  // action can live inline with the search bar (Figma clubs layout).
  const onlyActionNoTitle =
    !title && !leftAction && (!!rightAction || showNotificationBell);
  const hasHeaderRow = Boolean(
    title ||
    leftAction ||
    (onlyActionNoTitle && !searchInput) ||
    (!onlyActionNoTitle && (rightAction || showNotificationBell)),
  );

  const notificationBell = showNotificationBell ? (
    <Pressable
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        (onNotificationPress ?? (() => setModalVisible(true)))();
      }}
      style={styles.notificationBell}
    >
      <ExpoImage
        source={require('@/assets/icons/notification_bell.svg')}
        style={styles.bellIcon}
        contentFit="contain"
        tintColor={textColor}
      />
    </Pressable>
  ) : null;

  const backButton = showBackButton ? (
    <Pressable
      style={({ pressed }) => [
        ,
        { opacity: pressed ? 0.6 : 1 },
        styles.backButton,
      ]}
      onPress={() => {
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/profile'); // Fallback if no history
        }
      }}
    >
      <Ionicons name="arrow-back" size={24} color={backButtonColor} />
    </Pressable>
  ) : null;

  const resolvedLeftAction =
    showBackButton && backButtonPosition === 'left' ? backButton : leftAction;
  const resolvedRightAction =
    showBackButton && backButtonPosition === 'right'
      ? backButton
      : (rightAction ?? notificationBell);

  return (
    <>
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top,
            backgroundColor: bgColor,
          },
          height !== undefined && { height, justifyContent: 'center' },
          extendToEdges && {
            marginLeft: -insets.left,
            marginRight: -insets.right,
            paddingLeft: insets.left,
            paddingRight: insets.right,
          },
          containerStyle,
        ]}
      >
        {hasHeaderRow && (
          <View style={[styles.inner, align === 'left' && styles.innerLeft]}>
            {align === 'center' ? (
              <>
                <View style={styles.slot}>{resolvedLeftAction ?? null}</View>
                <Text
                  style={[
                    styles.title,
                    { textAlign: 'center', color: textColor },
                    titleStyle,
                  ]}
                  numberOfLines={1}
                >
                  {title ?? ''}
                </Text>
                <View style={styles.slot}>{resolvedRightAction ?? null}</View>
              </>
            ) : (
              <>
                <View style={styles.leftContent}>
                  {resolvedLeftAction && (
                    <View style={styles.leftActionItem}>
                      {resolvedLeftAction}
                    </View>
                  )}
                  {title ? (
                    <Text
                      style={[styles.titleLeft, { color: textColor }]}
                      numberOfLines={1}
                    >
                      {title}
                    </Text>
                  ) : null}
                </View>
                {resolvedRightAction && (
                  <View style={styles.rightActionItem}>
                    {resolvedRightAction}
                  </View>
                )}
              </>
            )}
          </View>
        )}
        {searchInput && (
          <View
            style={[
              styles.searchWrapper,
              !hasHeaderRow && !!resolvedRightAction && styles.searchWrapperRow,
              insets.top === 0 && styles.searchWrapperCentered,
            ]}
          >
            <View
              style={
                !hasHeaderRow && resolvedRightAction
                  ? styles.searchFlex
                  : undefined
              }
            >
              {searchInput}
            </View>
            {!hasHeaderRow && resolvedRightAction && (
              <View>{resolvedRightAction}</View>
            )}
          </View>
        )}
      </View>

      {!onNotificationPress && (
        <NotificationsModal
          visible={modalVisible}
          onDismiss={() => setModalVisible(false)}
          notifications={notifications}
          loading={loading}
          onNotificationPress={markRead}
        />
      )}
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    shadowColor: colors.blueSecondary,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 24,
    elevation: 4,
  },
  inner: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
  },
  innerLeft: {
    height: 64,
  },
  slot: {
    width: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flex: 1,
    fontSize: 20,
    fontFamily: typography.fontFamily.manropeExtraBold,
    letterSpacing: -0.3,
  },
  leftContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  titleLeft: {
    fontSize: 24,
    fontFamily: typography.fontFamily.manropeExtraBold,
    letterSpacing: -0.3,
  },
  leftActionItem: {
    marginRight: 16,
  },
  rightActionItem: {
    marginLeft: 16,
  },
  searchWrapper: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    paddingTop: 4,
  },
  // Without a status bar above, same space over and under the search bar
  searchWrapperCentered: {
    paddingTop: 16,
  },
  searchWrapperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  searchFlex: {
    flex: 1,
  },
  notificationBell: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellIcon: {
    width: 36,
    height: 36,
  },
  backButton: {
    padding: 8,
    marginLeft: -8, // Optional: slightly offset to align with edge better
  },
});
