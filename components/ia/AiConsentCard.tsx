import React from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, typography } from '@/constants/theme';

const PRIVACY_URL = 'https://ag0ra.pro/privacidad';

interface AiConsentCardProps {
  onAccept: () => void;
  onDecline: () => void;
}

export function AiConsentCard({ onAccept, onDecline }: AiConsentCardProps) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Antes de usar Bufi</Text>
      <Text style={styles.text}>
        Bufi usa Claude, una inteligencia artificial de Anthropic que funciona
        en Amazon Web Services (AWS), un proveedor externo.
      </Text>
      <Text style={styles.text}>
        Para responderte, tus mensajes, la conversación reciente y los datos de
        tu cuenta (nombre y correo) se envían a nuestro servidor, y lo necesario
        para generar la respuesta se comparte con AWS. No escribas información
        sensible.
      </Text>
      <Text
        style={styles.link}
        accessibilityRole="link"
        onPress={() => void Linking.openURL(PRIVACY_URL)}
      >
        Leer la política de privacidad
      </Text>
      <Pressable
        style={styles.accept}
        onPress={onAccept}
        accessibilityRole="button"
      >
        <Text style={styles.acceptText}>Aceptar y continuar</Text>
      </Pressable>
      <Pressable
        style={styles.decline}
        onPress={onDecline}
        accessibilityRole="button"
      >
        <Text style={styles.declineText}>Ahora no</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    backgroundColor: colors.white,
    padding: 20,
    gap: 12,
  },
  title: {
    fontSize: 18,
    color: colors.gray950,
    fontFamily: typography.fontFamily.manropeBold,
  },
  text: {
    fontSize: 14,
    lineHeight: 21,
    color: colors.gray700,
    fontFamily: typography.fontFamily.interRegular,
  },
  link: {
    fontSize: 14,
    color: colors.bluePrimary,
    textDecorationLine: 'underline',
    fontFamily: typography.fontFamily.interSemiBold,
  },
  accept: {
    alignItems: 'center',
    borderRadius: 30,
    paddingVertical: 14,
    backgroundColor: colors.bluePrimary,
  },
  acceptText: {
    fontSize: 15,
    color: colors.white,
    fontFamily: typography.fontFamily.manropeBold,
  },
  decline: { alignItems: 'center', paddingVertical: 8 },
  declineText: {
    fontSize: 14,
    color: colors.bluePrimary,
    fontFamily: typography.fontFamily.manropeBold,
  },
});
