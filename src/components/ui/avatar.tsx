import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { AppText } from '@/components/ui/app-text';
import {
  colors,
  fontFamilies,
  fontSizes,
  fontWeights,
  spacing,
} from '@/constants/theme';
import { getInitials } from '@/utils/name.utils';

type AvatarProps = {
  uri?: string | null;
  name?: string | null;
  size?: number;
  accessibilityLabel?: string;
};

export function Avatar({
  uri,
  name,
  size = spacing.huge,
  accessibilityLabel,
}: AvatarProps) {
  const [failedUri, setFailedUri] = useState<string | null>(null);
  const showImage = Boolean(uri) && failedUri !== uri;
  const initials = getInitials(name);
  const radius = size / 2;

  return (
    <View
      style={[styles.container, { width: size, height: size, borderRadius: radius }]}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel ?? name ?? initials}
    >
      {showImage && uri ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size, borderRadius: radius }}
          contentFit="cover"
          transition={150}
          cachePolicy="memory-disk"
          onError={() => setFailedUri(uri ?? null)}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <AppText
          style={{
            fontSize: Math.max(fontSizes.sm, Math.round(size * 0.4)),
            fontFamily: fontFamilies.heading,
            fontWeight: fontWeights.semibold,
            color: colors.onPrimary,
          }}
        >
          {initials}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
});
