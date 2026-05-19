import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

const THEMES = [
  { id: 'light', title: 'Premium Light', icon: '☀️', sub: 'Harmonious palettes, clean white backing' },
  { id: 'dark', title: 'Deep Dark Slate', icon: '🌙', sub: 'Reduced blue-light emission, glowing outlines' },
  { id: 'system', title: 'System Default', icon: '⚙️', sub: 'Sync automatically with mobile device settings' }
];

export default function ThemeScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState('light');

  const handleSave = () => {
    Alert.alert("Success", "Theme preference saved successfully.");
    navigation.goBack();
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Theme</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>App Theme Mode</Text>
        {THEMES.map((t) => {
          const isSelected = selected === t.id;
          return (
            <TouchableOpacity 
              key={t.id} 
              style={[styles.card, isSelected && styles.cardSelected]}
              onPress={() => setSelected(t.id)}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 24, marginRight: Spacing.md }}>{t.icon}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, isSelected && styles.textSelected]}>{t.title}</Text>
                <Text style={styles.sub}>{t.sub}</Text>
              </View>
              {isSelected && <Text style={styles.checkIcon}>✓</Text>}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveText}>Apply Theme Preference</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
    borderBottomWidth: 1, borderBottomColor: Colors.borderLight,
    backgroundColor: Colors.surface,
  },
  backBtn: { padding: Spacing.xs },
  backArrow: { fontSize: 22, fontWeight: '700', color: Colors.text },
  headerTitle: { fontSize: 16, fontWeight: '900', color: Colors.text },
  scroll: { padding: Spacing.xl },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md, letterSpacing: -0.2 },
  card: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderWidth: 1.5, borderColor: Colors.border, borderRadius: Radius.lg,
    padding: Spacing.lg, marginBottom: Spacing.md, ...Shadows.sm,
  },
  cardSelected: { borderColor: Colors.primary, backgroundColor: Colors.primaryBg },
  title: { fontSize: 14, fontWeight: '800', color: Colors.text },
  textSelected: { color: Colors.primaryDark },
  sub: { fontSize: 11, color: Colors.textMuted, marginTop: 4, fontWeight: '500' },
  checkIcon: { fontSize: 16, fontWeight: '800', color: Colors.primary },
  saveBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg, height: 48,
    alignItems: 'center', justifyContent: 'center', marginTop: Spacing.xl, ...Shadows.glow,
  },
  saveText: { fontSize: 13, fontWeight: '800', color: '#FFF' },
});
