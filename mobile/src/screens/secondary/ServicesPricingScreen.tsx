import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAuthStore } from '../../store/authStore';

const ALL_SKILLS = [
  'Plumber', 'Electrician', 'AC Repair', 'Appliance Repair', 
  'Mechanic', 'Tutor', 'Beautician', 'Cleaning'
];

export default function ServicesPricingScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const user = useAuthStore(state => state.user);

  const [skills, setSkills] = useState<string[]>([]);
  const [baseRate, setBaseRate] = useState('1500');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    const fetchProfile = async () => {
      try {
        const snap = await getDoc(doc(db, 'providers', user.uid));
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.skills)) setSkills(data.skills);
          if (data.baseRate) setBaseRate(String(data.baseRate));
        }
      } catch (e) {
        console.warn(e);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

  const toggleSkill = (skill: string) => {
    if (skills.includes(skill)) {
      setSkills(skills.filter(s => s !== skill));
    } else {
      setSkills([...skills, skill]);
    }
  };

  const handleSave = async () => {
    if (!user?.uid) return;
    setSaving(true);
    try {
      await updateDoc(doc(db, 'providers', user.uid), {
        skills,
        baseRate: parseInt(baseRate) || 1500
      });
      Alert.alert("Success", "Your services and pricing are updated dynamically.");
      navigation.goBack();
    } catch (e: any) {
      Alert.alert("Error", "Failed to save details: " + e.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.bg, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Services & Pricing</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Pricing input */}
        <Text style={styles.sectionTitle}>Set Consultation Rate</Text>
        <View style={styles.rateCard}>
          <Text style={styles.rateLabel}>Base Visit Fee (PKR)</Text>
          <View style={styles.inputRow}>
            <Text style={styles.pkrPrefix}>PKR</Text>
            <TextInput 
              style={styles.rateInput}
              keyboardType="number-pad"
              value={baseRate}
              onChangeText={setBaseRate}
            />
          </View>
          <Text style={styles.rateSub}>This base rate is factored by the AI Matching engine into recommended scores.</Text>
        </View>

        {/* Skill checkbox triggers */}
        <Text style={styles.sectionTitle}>Active Service Categories</Text>
        <Text style={styles.sectionSub}>Select the skills you want to receive active dispatch requests for:</Text>
        
        <View style={styles.skillsGrid}>
          {ALL_SKILLS.map((skill) => {
            const isActive = skills.includes(skill);
            return (
              <TouchableOpacity
                key={skill}
                style={[styles.skillChip, isActive && styles.skillChipActive]}
                onPress={() => toggleSkill(skill)}
                activeOpacity={0.8}
              >
                <Text style={[styles.skillText, isActive && styles.skillTextActive]}>
                  {skill} {isActive ? '✓' : '+'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
          {saving ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <Text style={styles.saveText}>Save Changes</Text>
          )}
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
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: Spacing.sm, letterSpacing: -0.2 },
  sectionSub: { fontSize: 11, color: Colors.textMuted, marginBottom: Spacing.md, fontWeight: '600', lineHeight: 17 },
  rateCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.xl, padding: Spacing.xl,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.xl, ...Shadows.sm,
  },
  rateLabel: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginBottom: 8 },
  inputRow: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 2, borderBottomColor: Colors.primary, paddingVertical: 4 },
  pkrPrefix: { fontSize: 18, fontWeight: '900', color: Colors.textMuted, marginRight: 8 },
  rateInput: { flex: 1, fontSize: 20, fontWeight: '800', color: Colors.text, padding: 0 },
  rateSub: { fontSize: 11, color: Colors.textMuted, marginTop: 10, fontWeight: '500', lineHeight: 16 },
  skillsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md, marginBottom: Spacing.xl },
  skillChip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: Radius.lg,
    backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border,
  },
  skillChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryBg },
  skillText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  skillTextActive: { color: Colors.primaryDark },
  saveBtn: {
    backgroundColor: Colors.primary, borderRadius: Radius.lg, height: 48,
    alignItems: 'center', justifyContent: 'center', marginTop: Spacing.md, ...Shadows.glow,
  },
  saveText: { fontSize: 13, fontWeight: '800', color: '#FFF' },
});
