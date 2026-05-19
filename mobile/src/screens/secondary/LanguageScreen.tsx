import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

const LANGUAGES = [
  { id: 'en', title: 'English', native: 'English', sub: 'Standard operational language' },
  { id: 'ur', title: 'Urdu', native: 'اردو', sub: 'مکمل اردو انٹرفیس اور صوتی مدد' },
  { id: 'ur_roman', title: 'Roman Urdu', native: 'Roman Urdu', sub: 'Urdu words using English script' },
];

export default function LanguageScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState('en');

  const handleSave = () => {
    Alert.alert("Success", "Language settings saved. The system is re-indexing matching configurations.");
    navigation.goBack();
  };

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Select Language</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text style={styles.sectionTitle}>Preferred Language</Text>
        {LANGUAGES.map((lang) => {
          const isSelected = selected === lang.id;
          return (
            <TouchableOpacity 
              key={lang.id} 
              style={[styles.card, isSelected && styles.cardSelected]}
              onPress={() => setSelected(lang.id)}
              activeOpacity={0.8}
            >
              <View style={{ flex: 1 }}>
                <View style={styles.titleRow}>
                  <Text style={[styles.title, isSelected && styles.textSelected]}>{lang.title}</Text>
                  <Text style={[styles.native, isSelected && styles.textSelected]}>({lang.native})</Text>
                </View>
                <Text style={styles.sub}>{lang.sub}</Text>
              </View>
              {isSelected && <Text style={styles.checkIcon}>✓</Text>}
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={styles.saveText}>Save Changes</Text>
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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  title: { fontSize: 14, fontWeight: '800', color: Colors.text },
  native: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  textSelected: { color: Colors.primaryDark },
  sub: { fontSize: 11, color: Colors.textMuted, marginTop: 4, fontWeight: '500' },
  checkIcon: { fontSize: 16, fontWeight: '800', color: Colors.primary },
  saveBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg, height: 48,
    alignItems: 'center', justifyContent: 'center', marginTop: Spacing.xl, ...Shadows.glow,
  },
  saveText: { fontSize: 13, fontWeight: '800', color: '#FFF' },
});
