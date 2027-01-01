import { Ionicons } from '@expo/vector-icons';
import { BottomSheetModal, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import React, { forwardRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { FlatList } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import AppBottomSheet from '@/components/AppBottomSheet';
import { BUILDINGS } from '@/constants/mapData';
import { colors, typography } from '@/constants/theme';
import type { BuildingData } from '@/types/map';

// Collapsed, the sheet still shows the title and the distance and time.
const COLLAPSED_HEIGHT = 112;

export interface RouteNavigationInfo {
  instruction: string;
  icon: 'arrow-back' | 'arrow-forward' | 'arrow-up' | 'flag' | 'locate';
  remaining: string;
  arrived: boolean;
}

interface RouteSheetProps {
  originLabel: string | null;
  destinationLabel: string | null;
  routeSummary: string | null;
  selectingField: 'origin' | 'destination' | null;
  locationAvailable: boolean;
  // Set while the user is being guided along the route
  navigation: RouteNavigationInfo | null;
  canStart: boolean;
  searchQuery: string;
  onSearchChange: (text: string) => void;
  onSelectField: (field: 'origin' | 'destination') => void;
  onSelectBuilding: (building: BuildingData) => void;
  onSelectMyLocation: () => void;
  onClear: () => void;
  onStart: () => void;
  onStop: () => void;
  onClose: () => void;
  onDismiss: () => void;
}

const RouteSheet = forwardRef<BottomSheetModal, RouteSheetProps>(
  (
    {
      originLabel,
      destinationLabel,
      routeSummary,
      selectingField,
      locationAvailable,
      navigation,
      canStart,
      searchQuery,
      onSearchChange,
      onSelectField,
      onSelectBuilding,
      onSelectMyLocation,
      onClear,
      onStart,
      onStop,
      onClose,
      onDismiss,
    },
    ref,
  ) => {
    const insets = useSafeAreaInsets();
    const removeAccents = (s: string) =>
      s.normalize('NFD').replace(/\p{M}/gu, '');
    const q = removeAccents(searchQuery.toLowerCase().trim());
    const filtered = BUILDINGS.filter(
      (b) =>
        removeAccents(b.label.toLowerCase()).includes(q) ||
        removeAccents(b.code.toLowerCase()).includes(q) ||
        b.aliases.some((a) => removeAccents(a.toLowerCase()).includes(q)),
    );

    const content = navigation ? (
      <View style={styles.content}>
        <View style={styles.instructionRow}>
          <View style={styles.instructionIcon}>
            <Ionicons name={navigation.icon} size={26} color={colors.white} />
          </View>
          <View style={styles.instructionTexts}>
            <Text
              style={styles.instruction}
              numberOfLines={2}
              accessibilityLiveRegion="polite"
            >
              {navigation.instruction}
            </Text>
            {!navigation.arrived && (
              <Text style={styles.summaryText}>{navigation.remaining}</Text>
            )}
          </View>
        </View>
        <Pressable
          style={[
            styles.button,
            styles.fullWidthButton,
            navigation.arrived ? styles.startButton : styles.secondaryButton,
          ]}
          onPress={navigation.arrived ? onClose : onStop}
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.buttonText,
              !navigation.arrived && styles.secondaryButtonText,
            ]}
          >
            {navigation.arrived ? 'Listo' : 'Terminar'}
          </Text>
        </Pressable>
      </View>
    ) : (
      <View style={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Ruta</Text>
            {routeSummary && (
              <View style={styles.summary}>
                <Ionicons name="walk" size={18} color={colors.bluePrimary} />
                <Text style={styles.summaryText}>{routeSummary}</Text>
              </View>
            )}
          </View>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel="Cerrar ruta"
          >
            <Ionicons name="close" size={22} color={colors.gray700} />
          </Pressable>
        </View>

        <Pressable
          style={[
            styles.fieldRow,
            selectingField === 'origin' && styles.fieldActive,
          ]}
          onPress={() => onSelectField('origin')}
        >
          <View style={[styles.dot, { backgroundColor: '#4285F4' }]} />
          <Text
            style={[
              styles.fieldText,
              !originLabel && !locationAvailable && styles.placeholder,
            ]}
          >
            {originLabel ??
              (locationAvailable ? 'Mi ubicación' : 'Seleccionar origen')}
          </Text>
        </Pressable>

        <Pressable
          style={[
            styles.fieldRow,
            selectingField === 'destination' && styles.fieldActive,
          ]}
          onPress={() => onSelectField('destination')}
        >
          <View style={[styles.dot, { backgroundColor: '#F1C806' }]} />
          <Text
            style={[styles.fieldText, !destinationLabel && styles.placeholder]}
          >
            {destinationLabel ?? 'Seleccionar destino'}
          </Text>
        </Pressable>

        {selectingField && (
          <View style={styles.searchSection}>
            <BottomSheetTextInput
              style={styles.searchInput}
              placeholder="Buscar edificio..."
              placeholderTextColor={colors.searchPlaceholder}
              value={searchQuery}
              onChangeText={onSearchChange}
              autoCorrect={false}
              autoFocus
            />
            <FlatList
              data={filtered}
              keyExtractor={(item) => item.id.toString()}
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                selectingField === 'origin' && locationAvailable ? (
                  <Pressable
                    style={styles.listItem}
                    onPress={onSelectMyLocation}
                  >
                    <Ionicons
                      name="locate"
                      size={18}
                      color={colors.bluePrimary}
                    />
                    <Text style={styles.listItemText}>Mi ubicación</Text>
                  </Pressable>
                ) : undefined
              }
              renderItem={({ item }) => (
                <Pressable
                  style={styles.listItem}
                  onPress={() => onSelectBuilding(item)}
                >
                  <Ionicons
                    name="business-outline"
                    size={18}
                    color={colors.gray700}
                  />
                  <Text style={styles.listItemText}>{item.label}</Text>
                </Pressable>
              )}
            />
          </View>
        )}

        {!selectingField && (originLabel || destinationLabel) && (
          <View style={styles.buttonsRow}>
            <Pressable
              style={[styles.button, styles.secondaryButton]}
              onPress={onClear}
              accessibilityRole="button"
            >
              <Text style={[styles.buttonText, styles.secondaryButtonText]}>
                Limpiar
              </Text>
            </Pressable>
            {canStart && (
              <Pressable
                style={[styles.button, styles.startButton]}
                onPress={onStart}
                accessibilityRole="button"
              >
                <Ionicons name="navigate" size={16} color={colors.white} />
                <Text style={styles.buttonText}>Empezar</Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    );

    return (
      <AppBottomSheet
        ref={ref}
        snapPoints={[COLLAPSED_HEIGHT]}
        index={1}
        withBackdrop={false}
        topInset={insets.top}
        enablePanDownToClose={false}
        enableContentPanningGesture={!selectingField}
        onDismiss={onDismiss}
      >
        {content}
      </AppBottomSheet>
    );
  },
);

RouteSheet.displayName = 'RouteSheet';

export default RouteSheet;

const styles = StyleSheet.create({
  content: {
    width: '100%',
    marginTop: -16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    minHeight: 56,
    marginBottom: 12,
  },
  title: {
    fontSize: 24,
    fontFamily: typography.fontFamily.manropeExtraBold,
    color: colors.blueSecondary,
    lineHeight: 32,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.gray100,
    marginBottom: 8,
  },
  fieldActive: {
    borderWidth: 1.5,
    borderColor: colors.bluePrimary,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  fieldText: {
    fontSize: 15,
    fontFamily: typography.fontFamily.interMedium,
    color: colors.gray900,
  },
  placeholder: {
    color: colors.searchPlaceholder,
  },
  searchSection: {
    marginTop: 8,
  },
  searchInput: {
    backgroundColor: colors.gray100,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: typography.fontFamily.interRegular,
    color: colors.gray900,
  },
  list: {
    maxHeight: 180,
    marginTop: 8,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
  },
  listItemText: {
    fontSize: 14,
    fontFamily: typography.fontFamily.interRegular,
    color: colors.gray900,
  },
  summary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  summaryText: {
    fontSize: 15,
    fontFamily: typography.fontFamily.interSemiBold,
    color: colors.bluePrimary,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  button: {
    flexGrow: 1,
    flexBasis: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 12,
  },
  fullWidthButton: {
    flexGrow: 0,
    flexBasis: 'auto',
  },
  startButton: {
    backgroundColor: colors.bluePrimary,
  },
  secondaryButton: {
    backgroundColor: '#E0E3E6',
  },
  buttonText: {
    fontSize: 15,
    fontFamily: typography.fontFamily.interBold,
    color: colors.white,
  },
  secondaryButtonText: {
    color: colors.blueDark,
  },
  instructionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    marginBottom: 12,
  },
  instructionIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.bluePrimary,
  },
  instructionTexts: {
    flex: 1,
    gap: 2,
  },
  instruction: {
    fontSize: 18,
    lineHeight: 23,
    fontFamily: typography.fontFamily.manropeExtraBold,
    color: colors.blueSecondary,
  },
});
