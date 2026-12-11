import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../ThemeProvider';
import { Button } from '../ui/Button';
import { StickerCollage } from '../ui/StickerCollage';
import { PageDots } from '../ui/PageDots';
import { TITLE_SCALE } from '../ui/TopAppBar';

type Props = { index: number; onGoTo: (index: number) => void; onSkip: () => void };

export function WelcomePage({ index, onGoTo, onSkip }: Props) {
  const { colors, type, fonts, spacing, size } = useTheme();
  return (
    <ScrollView contentContainerStyle={[styles.page, { paddingTop: spacing[4], paddingHorizontal: spacing[6], paddingBottom: spacing[8] }]}>
      <View style={[styles.header, { height: size.tapMin }]}>
        <Text style={[type.titleLarge, { fontFamily: fonts.display, color: colors.onSurface }]}>mise.</Text>
        <Button label="Passer" variant="text" hint="Garde les réglages proposés et ouvre l’app" onPress={onSkip} />
      </View>
      <StickerCollage />
      <View style={styles.spacer} />
      <View style={{ gap: spacing[3] }}>
        <Text accessibilityRole="header" accessibilityLabel="Planifie ta semaine en 5 minutes." maxFontSizeMultiplier={TITLE_SCALE} style={[type.displaySmall, { color: colors.onSurface }]}>
          Ta semaine,{'\n'}
          <Text style={[type.accent, { color: colors.onSurface }]}>planifiée en 5 minutes.</Text>
        </Text>
        <Text style={[type.bodyLarge, { color: colors.onSurfaceVariant }]}>
          Mise choisit tes repas selon ton budget et ton temps, puis prépare ta liste de courses rangée par rayon.
        </Text>
      </View>
      <View style={[styles.footer, { marginTop: spacing[8] }]}>
        <PageDots count={3} index={index} onSelect={onGoTo} />
        <Button
          label="Suivant"
          size="m"
          icon="arrow-forward"
          onPress={() => onGoTo(1)}
        />
      </View>
      <Text style={[type.bodySmall, styles.hint, { marginTop: spacing[3], color: colors.onSurfaceVariant }]}>
        Glisse vers la gauche pour continuer
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  spacer: { flexGrow: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hint: { textAlign: 'center' },
});
