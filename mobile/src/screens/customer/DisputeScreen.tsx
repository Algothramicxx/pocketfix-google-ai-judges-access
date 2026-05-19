import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, Keyboard, KeyboardAvoidingView, Platform } from 'react-native';
import AppButton from '../../components/AppButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';

const CATEGORIES = [
  { id: 'no_show', icon: '😤', title: 'Provider No-Show', desc: 'The service provider did not arrive at the scheduled time.' },
  { id: 'pricing', icon: '💰', title: 'Pricing Dispute', desc: 'I was charged more than the agreed-upon estimate.' },
  { id: 'quality', icon: '⚙️', title: 'Quality of Service', desc: 'The work performed was incomplete or unsatisfactory.' },
  { id: 'other', icon: '💬', title: 'Other Issue', desc: 'Something else went wrong with my booking.' },
];

export default function DisputeScreen({ navigation }: any) {
  const [selected, setSelected] = useState<string | null>(null);
  const [bookingRef, setBookingRef] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<{ name: string; size: string; uri: string } | null>(null);
  const insets = useSafeAreaInsets();

  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (!selected) {
      Alert.alert('Select Issue', 'Please select an issue category');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Details', 'Please describe what happened');
      return;
    }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    setLoading(false);
    Alert.alert('Dispute Submitted', 'Our AI support assistant will review your case and respond within 24 hours.', [
      { text: 'OK', onPress: () => navigation.goBack() },
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <View style={[styles.bg, { paddingTop: insets.top }]}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerBrand}>✦ PocketFix</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Dispute & Support</Text>
          <Text style={styles.subtitle}>
            We're here to help resolve your issue quickly. Please provide details below.
          </Text>

          {/* Issue categories */}
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.catCard, selected === cat.id && styles.catCardSelected]}
              onPress={() => setSelected(cat.id)}
              activeOpacity={0.8}
            >
              <View style={[styles.catIcon, selected === cat.id && styles.catIconSelected]}>
                <Text style={{ fontSize: 20 }}>{cat.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.catTitle, selected === cat.id && styles.catTitleSelected]}>{cat.title}</Text>
                <Text style={styles.catDesc}>{cat.desc}</Text>
              </View>
              {selected === cat.id && <Text style={{ color: Colors.primary, fontWeight: '700' }}>✓</Text>}
            </TouchableOpacity>
          ))}

          {/* AI Assistant */}
          <View style={styles.aiBox}>
            <View style={styles.aiHeader}>
              <View style={styles.aiAvatar}><Text style={{ fontSize: 18 }}>🤖</Text></View>
              <View>
                <Text style={styles.aiName}>AI Support Assistant</Text>
                <Text style={styles.aiStatus}>● Ready to help</Text>
              </View>
            </View>
            <Text style={styles.aiText}>
              I can help process your claim instantly for common issues like no-shows. Please select an issue category above and provide any details or evidence below. Once submitted, I'll review and provide an immediate resolution or escalate to a human agent if needed.
            </Text>
          </View>

          {/* Issue Details */}
          <Text style={styles.formTitle}>Issue Details</Text>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Booking Reference (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. BK-12345"
              placeholderTextColor={Colors.textMuted}
              value={bookingRef}
              onChangeText={setBookingRef}
            />
          </View>
          <View style={styles.inputWrapper}>
            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Please describe what happened in detail..."
              placeholderTextColor={Colors.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Evidence upload */}
          <Text style={styles.formTitle}>Evidence Upload</Text>
          <Text style={styles.evidenceSub}>Upload photos of receipts, messages, or incomplete work to speed up resolution.</Text>
          
          {uploadedImage ? (
            <View style={styles.previewCard}>
              <View style={styles.previewLeft}>
                <Text style={{ fontSize: 32 }}>🖼️</Text>
                <View>
                  <Text style={styles.previewName}>{uploadedImage.name}</Text>
                  <Text style={styles.previewSize}>{uploadedImage.size}</Text>
                </View>
              </View>
              <TouchableOpacity 
                style={styles.removeBtn} 
                onPress={() => setUploadedImage(null)}
              >
                <Text style={styles.removeText}>✕ Remove</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity 
              style={styles.uploadBox}
              onPress={() => {
                Alert.alert(
                  "Upload Evidence",
                  "Choose an evidence photo to attach to your dispute claim:",
                  [
                    {
                      text: "📷 Service Receipt (1.2 MB)",
                      onPress: () => setUploadedImage({
                        name: "receipt_evidence_04.jpg",
                        size: "1.2 MB",
                        uri: "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=500"
                      })
                    },
                    {
                      text: "🔧 Damaged Pipes / Bad Work (2.4 MB)",
                      onPress: () => setUploadedImage({
                        name: "leaky_pipes_damaged.png",
                        size: "2.4 MB",
                        uri: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=500"
                      })
                    },
                    {
                      text: "💬 Chat Logs Conflict (940 KB)",
                      onPress: () => setUploadedImage({
                        name: "chat_logs_screenshot.png",
                        size: "940 KB",
                        uri: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=500"
                      })
                    },
                    { text: "Cancel", style: "cancel" }
                  ]
                );
              }}
            >
              <Text style={{ fontSize: 32, marginBottom: Spacing.sm }}>☁️</Text>
              <Text style={styles.uploadText}>Tap to upload photos</Text>
              <Text style={styles.uploadHint}>JPG, PNG up to 10MB</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelLink}>
            <Text style={styles.cancelText}>Cancel</Text>
          </TouchableOpacity>

          <AppButton
            label="Submit Request ➤"
            onPress={handleSubmit}
            loading={loading}
            disabled={!selected}
            style={{ marginTop: Spacing.md, marginBottom: Spacing['3xl'] }}
          />
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl, paddingVertical: Spacing.md,
  },
  headerBrand: { ...Typography.h2, color: Colors.primary, fontSize: 20 },
  backArrow: { fontSize: 22, fontWeight: '700', color: Colors.text },
  scroll: { padding: Spacing.xl },
  title: { ...Typography.h1, marginBottom: Spacing.sm },
  subtitle: { ...Typography.bodySm, marginBottom: Spacing.xl },
  catCard: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.md,
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.md,
    borderWidth: 1.5, borderColor: Colors.border, ...Shadows.sm,
  },
  catCardSelected: { borderColor: Colors.primary, backgroundColor: Colors.primaryBg },
  catIcon: {
    width: 44, height: 44, borderRadius: Radius.sm, backgroundColor: Colors.borderLight,
    alignItems: 'center', justifyContent: 'center',
  },
  catIconSelected: { backgroundColor: Colors.primaryMuted },
  catTitle: { fontSize: 15, fontWeight: '700', color: Colors.text, marginBottom: 2 },
  catTitleSelected: { color: Colors.primaryDark },
  catDesc: { ...Typography.caption, lineHeight: 17 },
  aiBox: {
    backgroundColor: Colors.primaryBg, borderRadius: Radius.lg, padding: Spacing.lg, marginTop: Spacing.md, marginBottom: Spacing.xl,
    borderLeftWidth: 4, borderLeftColor: Colors.primary,
  },
  aiHeader: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  aiAvatar: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primaryMuted,
    alignItems: 'center', justifyContent: 'center',
  },
  aiName: { fontSize: 14, fontWeight: '700', color: Colors.primaryDark },
  aiStatus: { fontSize: 11, color: Colors.success },
  aiText: { ...Typography.bodySm, color: Colors.textSecondary, lineHeight: 19 },
  formTitle: { ...Typography.h3, marginBottom: Spacing.md, marginTop: Spacing.sm },
  inputWrapper: { marginBottom: Spacing.md },
  inputLabel: { ...Typography.caption, color: Colors.textSecondary, marginBottom: Spacing.sm },
  input: {
    backgroundColor: Colors.surface, borderRadius: Radius.md, borderWidth: 1.5, borderColor: Colors.border,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md, fontSize: 14, color: Colors.text,
  },
  textArea: { minHeight: 100 },
  evidenceSub: { ...Typography.caption, marginBottom: Spacing.md, lineHeight: 17 },
  uploadBox: {
    borderWidth: 2, borderColor: Colors.border, borderStyle: 'dashed', borderRadius: Radius.lg,
    paddingVertical: Spacing['3xl'], alignItems: 'center', backgroundColor: Colors.surface, marginBottom: Spacing.lg,
  },
  uploadText: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  uploadHint: { fontSize: 11, color: Colors.textMuted, marginTop: 4 },
  cancelLink: { alignSelf: 'center', padding: Spacing.sm },
  cancelText: { fontSize: 14, color: Colors.textSecondary, fontWeight: '600' },
  previewCard: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.primaryMuted,
    borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.lg, ...Shadows.sm,
  },
  previewLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  previewName: { fontSize: 14, fontWeight: '700', color: Colors.text },
  previewSize: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  removeBtn: { backgroundColor: '#FEE2E2', paddingHorizontal: 12, paddingVertical: 8, borderRadius: Radius.sm },
  removeText: { fontSize: 12, fontWeight: '700', color: Colors.error },
});
