import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { AppText } from '@/components/ui/app-text';
import { Card } from '@/components/ui/card';
import { Screen } from '@/components/ui/screen';
import { ScreenHeader } from '@/components/ui/screen-header';
import {
  borderWidths,
  colors,
  iconSizes,
  layout,
  radii,
  spacing,
} from '@/constants/theme';
import { es, formatMessage } from '@/i18n/es';

type HubSection = {
  title: string;
  description: string;
  icon: 'list-outline' | 'calendar-outline' | 'home-outline';
  href: '/admin/tasks' | '/admin/assignments' | '/admin/household';
};

const SECTIONS: HubSection[] = [
  {
    title: es.admin.tasksSection,
    description: es.admin.tasksDescription,
    icon: 'list-outline',
    href: '/admin/tasks',
  },
  {
    title: es.admin.assignmentsSection,
    description: es.admin.assignmentsDescription,
    icon: 'calendar-outline',
    href: '/admin/assignments',
  },
  {
    title: es.admin.householdSection,
    description: es.admin.householdDescription,
    icon: 'home-outline',
    href: '/admin/household',
  },
];

export function AdminHubScreen() {
  const router = useRouter();

  return (
    <Screen scroll contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <ScreenHeader title={es.admin.title} subtitle={es.admin.subtitle} />
        <View style={styles.sections}>
          {SECTIONS.map((section) => (
            <Pressable
              key={section.href}
              onPress={() => router.push(section.href)}
              accessibilityRole="button"
              accessibilityLabel={formatMessage(es.admin.openA11y, {
                section: section.title,
              })}
              style={({ pressed }) => [pressed ? styles.pressed : null]}
            >
              <Card style={styles.card}>
                <View style={styles.iconContainer}>
                  <Ionicons
                    name={section.icon}
                    size={iconSizes.lg}
                    color={colors.primary}
                    accessibilityElementsHidden
                    importantForAccessibility="no"
                  />
                </View>
                <View style={styles.texts}>
                  <AppText variant="label">{section.title}</AppText>
                  <AppText variant="caption" color={colors.textSecondary}>
                    {section.description}
                  </AppText>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={iconSizes.md}
                  color={colors.textTertiary}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              </Card>
            </Pressable>
          ))}
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingBottom: spacing.xxxl,
  },
  container: {
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
    gap: spacing.xl,
  },
  sections: {
    gap: spacing.md,
  },
  card: {
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.85,
  },
  iconContainer: {
    width: layout.minTouchTarget,
    height: layout.minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.button,
    borderWidth: borderWidths.thin,
    borderColor: colors.borderStrong,
    backgroundColor: colors.primaryContainer,
  },
  texts: {
    flex: 1,
    gap: spacing.xs,
  },
});
