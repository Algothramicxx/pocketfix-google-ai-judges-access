import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, TextInput, Alert, Keyboard, KeyboardAvoidingView, Platform } from 'react-native';
import AppButton from '../../components/AppButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useAuthStore } from '../../store/authStore';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useTranslation } from 'react-i18next';

const CATEGORIES = [
  { id: 'no_show', icon: '😤', titleKey: 'disputes.noShowTitle', descKey: 'disputes.noShowDesc' },
  { id: 'pricing', icon: '💰', titleKey: 'disputes.pricingTitle', descKey: 'disputes.pricingDesc' },
  { id: 'quality', icon: '⚙️', titleKey: 'disputes.qualityTitle', descKey: 'disputes.qualityDesc' },
  { id: 'other', icon: '💬', titleKey: 'disputes.otherTitle', descKey: 'disputes.otherDesc' },
];

export default function DisputeScreen({ navigation }: any) {
  const { t, i18n } = useTranslation();
  const isUr = i18n.language === 'ur';
  const [selected, setSelected] = useState<string | null>(null);
  const [bookingRef, setBookingRef] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<{ name: string; size: string; uri: string } | null>(null);
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);

  const handleSubmit = async () => {
    Keyboard.dismiss();
    if (!selected) {
      Alert.alert(t('disputes.selectIssueTitle'), t('disputes.selectIssueMsg'));
      return;
    }
    if (!description.trim()) {
      Alert.alert(t('disputes.detailsTitle'), t('disputes.detailsMsg'));
      return;
    }
    setLoading(true);
    try {
      await addDoc(collection(db, 'disputes'), {
        customerId: user?.uid || 'anonymous',
        customerName: user?.name || 'Anonymous User',
        customerEmail: user?.email || '',
        category: selected,
        bookingRef: bookingRef || 'None Specified',
        description: description.trim(),
        status: 'open',
        evidence: uploadedImage ? uploadedImage.uri : null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setLoading(false);
      Alert.alert(t('disputes.disputeSupportTitle'), t('disputes.disputeSupportMsg'), [
        { text: t('common.ok'), onPress: () => navigation.goBack() },
      ]);
    } catch (e: any) {
      setLoading(false);
      console.error("Dispute submission failed:", e);
      Alert.alert(t('common.error'), t('disputes.disputeSupportError') + e.message);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: Colors.bg }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <View style={[styles.bg, { paddingTop: insets.top }]}>
        <View style={[styles.header, isUr && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Text style={styles.backArrow}>{isUr ? '→' : '←'}</Text>
          </TouchableOpacity>
          <Text style={styles.headerBrand}>✦ PocketFix</Text>
          <View style={{ width: 28 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={[styles.title, isUr && { textAlign: 'right' }]}>{t('disputes.title')}</Text>
          <Text style={[styles.subtitle, isUr && { textAlign: 'right' }]}>
            {t('disputes.subtitle')}
          </Text>

          {/* Issue categories */}
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.catCard, selected === cat.id && styles.catCardSelected, isUr && { flexDirection: 'row-reverse' }]}
              onPress={() => setSelected(cat.id)}
              activeOpacity={0.8}
            >
              <View style={[styles.catIcon, selected === cat.id && styles.catIconSelected]}>
                <Text style={{ fontSize: 20 }}>{cat.icon}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.catTitle, selected === cat.id && styles.catTitleSelected, isUr && { textAlign: 'right' }]}>{t(cat.titleKey)}</Text>
                <Text style={[styles.catDesc, isUr && { textAlign: 'right' }]}>{t(cat.descKey)}</Text>
              </View>
              {selected === cat.id && <Text style={{ color: Colors.primary, fontWeight: '700' }}>✓</Text>}
            </TouchableOpacity>
          ))}

          {/* AI Assistant */}
          <View style={styles.aiBox}>
            <View style={[styles.aiHeader, isUr && { flexDirection: 'row-reverse' }]}>
              <View style={styles.aiAvatar}><Text style={{ fontSize: 18 }}>🤖</Text></View>
              <View>
                <Text style={[styles.aiName, isUr && { textAlign: 'right' }]}>{t('disputes.aiName')}</Text>
                <Text style={[styles.aiStatus, isUr && { textAlign: 'right' }]}>{t('disputes.aiStatus')}</Text>
              </View>
            </View>
            <Text style={[styles.aiText, isUr && { textAlign: 'right' }]}>
              {t('disputes.aiText')}
            </Text>
          </View>

          {/* Issue Details */}
          <Text style={[styles.formTitle, isUr && { textAlign: 'right' }]}>{t('disputes.formTitle')}</Text>
          <View style={styles.inputWrapper}>
            <Text style={[styles.inputLabel, isUr && { textAlign: 'right' }]}>{t('disputes.bookingRefLabel')}</Text>
            <TextInput
              style={[styles.input, isUr && { textAlign: 'right' }]}
              placeholder={t('disputes.bookingRefPlaceholder')}
              placeholderTextColor={Colors.textMuted}
              value={bookingRef}
              onChangeText={setBookingRef}
            />
          </View>
          <View style={styles.inputWrapper}>
            <Text style={[styles.inputLabel, isUr && { textAlign: 'right' }]}>{t('disputes.descriptionLabel')}</Text>
            <TextInput
              style={[styles.input, styles.textArea, isUr && { textAlign: 'right' }]}
              placeholder={t('disputes.descriptionPlaceholder')}
              placeholderTextColor={Colors.textMuted}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          {/* Evidence upload */}
          <Text style={[styles.formTitle, isUr && { textAlign: 'right' }]}>{t('disputes.evidenceTitle')}</Text>
          <Text style={[styles.evidenceSub, isUr && { textAlign: 'right' }]}>{t('disputes.evidenceSub')}</Text>
          
          {uploadedImage ? (
            <View style={[styles.previewCard, isUr && { flexDirection: 'row-reverse' }]}>
              <View style={[styles.previewLeft, isUr && { flexDirection: 'row-reverse' }]}>
                <Text style={{ fontSize: 32 }}>🖼️</Text>
                <View>
                  <Text style={[styles.previewName, isUr && { textAlign: 'right' }]}>{uploadedImage.name}</Text>
                  <Text style={[styles.previewSize, isUr && { textAlign: 'right' }]}>{uploadedImage.size}</Text>
                </View>
              </View>
              <TouchableOpacity 
                style={styles.removeBtn} 
                onPress={() => setUploadedImage(null)}
              >
                <Text style={styles.removeText}>{t('disputes.removeBtn')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity 
              style={styles.uploadBox}
              onPress={() => {
                Alert.alert(
                  t('disputes.uploadTitle'),
                  t('disputes.uploadMsg'),
                  [
                    {
                      text: t('disputes.receiptLabel'),
                      onPress: () => setUploadedImage({
                        name: "receipt_evidence_04.jpg",
                        size: "1.2 MB",
                        uri: "https://images.unsplash.com/photo-1554415707-6e8cfc93fe23?w=500"
                      })
                    },
                    {
                      text: t('disputes.damagedLabel'),
                      onPress: () => setUploadedImage({
                        name: "leaky_pipes_damaged.png",
                        size: "2.4 MB",
                        uri: "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=500"
                      })
                    },
                    {
                      text: t('disputes.chatLogsLabel'),
                      onPress: () => setUploadedImage({
                        name: "chat_logs_screenshot.png",
                        size: "940 KB",
                        uri: "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=500"
                      })
                    },
                    { text: t('common.cancel'), style: "cancel" }
                  ]
                );
              }}
            >
              <Text style={{ fontSize: 32, marginBottom: Spacing.sm }}>☁️</Text>
              <Text style={styles.uploadText}>{t('disputes.uploadBoxText')}</Text>
              <Text style={styles.uploadHint}>{t('disputes.uploadBoxHint')}</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.cancelLink}>
            <Text style={styles.cancelText}>{t('common.cancel')}</Text>
          </TouchableOpacity>

          <AppButton
            label={t('disputes.submitRequestBtn')}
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
