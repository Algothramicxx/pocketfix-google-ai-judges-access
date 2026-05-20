import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors, Spacing, Radius, Shadows, Typography } from '../../theme/tokens';
import { useTranslation } from 'react-i18next';

export default function HelpSupportScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const { t, i18n } = useTranslation();
  const isUrdu = i18n.language === 'ur';
  const textAlignment = isUrdu ? 'right' : 'left';
  const flexDirection = isUrdu ? 'row-reverse' : 'row';

  const triggerCallSupport = () => {
    Alert.alert(
      t('support.emergencyTitle'),
      t('support.callingHelpline')
    );
  };

  // Safe load of translated FAQs array
  const rawFaqs = t('support.faqs', { returnObjects: true });
  const faqs = Array.isArray(rawFaqs) ? rawFaqs : [];

  return (
    <View style={[styles.bg, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={[styles.header, isUrdu && { flexDirection: 'row-reverse' }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} activeOpacity={0.7}>
          <Text style={styles.backArrow}>{isUrdu ? '→' : '←'}</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t('support.headerTitle')}</Text>
        <View style={{ width: 28 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        {/* Emergency Alert Box */}
        <View style={[
          styles.emergencyCard,
          isUrdu && { borderLeftWidth: 0, borderRightWidth: 4, borderRightColor: Colors.error, alignItems: 'flex-end' }
        ]}>
          <Text style={[styles.emergTitle, { textAlign: textAlignment }]}>
            {t('support.emergencyHelplineHeader')}
          </Text>
          <Text style={[styles.emergBody, { textAlign: textAlignment }]}>
            {t('support.emergencyHelplineBody')}
          </Text>
          <TouchableOpacity style={[styles.emergBtn, { width: '100%' }]} onPress={triggerCallSupport}>
            <Text style={styles.emergBtnText}>{t('support.callHelplineBtn')}</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Links */}
        <Text style={[styles.sectionTitle, { textAlign: textAlignment }]}>
          {t('support.quickHelpTools')}
        </Text>
        <View style={[styles.grid, isUrdu && { flexDirection: 'row-reverse' }]}>
          <TouchableOpacity 
            style={[styles.toolCard, { alignItems: isUrdu ? 'flex-end' : 'flex-start' }]} 
            onPress={() => navigation.navigate('Dispute')}
            activeOpacity={0.8}
          >
            <Text style={styles.toolIcon}>⚖️</Text>
            <Text style={[styles.toolLabel, { textAlign: textAlignment }]}>
              {t('support.disputeCenter')}
            </Text>
            <Text style={[styles.toolSub, { textAlign: textAlignment }]}>
              {t('support.disputeCenterSub')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={[styles.toolCard, { alignItems: isUrdu ? 'flex-end' : 'flex-start' }]} 
            onPress={() => Alert.alert(t('support.reportIssueTitle'), t('support.formLoaded'))}
            activeOpacity={0.8}
          >
            <Text style={styles.toolIcon}>📝</Text>
            <Text style={[styles.toolLabel, { textAlign: textAlignment }]}>
              {t('support.reportBug')}
            </Text>
            <Text style={[styles.toolSub, { textAlign: textAlignment }]}>
              {t('support.reportBugSub')}
            </Text>
          </TouchableOpacity>
        </View>

        {/* FAQ list */}
        <Text style={[styles.sectionTitle, { textAlign: textAlignment }]}>
          {t('support.faqsHeader')}
        </Text>
        {faqs.map((faq: any, i: number) => {
          const isOpen = expandedFaq === i;
          return (
            <TouchableOpacity 
              key={i} 
              style={styles.faqCard}
              onPress={() => setExpandedFaq(isOpen ? null : i)}
              activeOpacity={0.8}
            >
              <View style={[styles.faqHeader, isUrdu && { flexDirection: 'row-reverse' }]}>
                <Text style={[styles.faqQ, { textAlign: textAlignment, marginRight: isUrdu ? 0 : Spacing.md, marginLeft: isUrdu ? Spacing.md : 0 }]}>
                  {faq.q}
                </Text>
                <Text style={styles.faqToggle}>{isOpen ? '▲' : '▼'}</Text>
              </View>
              {isOpen && (
                <Text style={[styles.faqA, { textAlign: textAlignment }]}>
                  {faq.a}
                </Text>
              )}
            </TouchableOpacity>
          );
        })}

        <View style={{ height: 40 }} />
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
  emergencyCard: {
    backgroundColor: '#FEF2F2', borderLeftWidth: 4, borderLeftColor: Colors.error,
    borderRadius: Radius.lg, padding: Spacing.lg, marginBottom: Spacing.xl,
    borderWidth: 1, borderColor: '#FEE2E2', ...Shadows.sm,
  },
  emergTitle: { fontSize: 13, fontWeight: '900', color: Colors.error, marginBottom: Spacing.xs },
  emergBody: { fontSize: 11, color: Colors.textSecondary, lineHeight: 17, fontWeight: '600', marginBottom: Spacing.md },
  emergBtn: {
    backgroundColor: Colors.error, borderRadius: Radius.md, height: 40,
    alignItems: 'center', justifyContent: 'center', ...Shadows.sm,
  },
  emergBtnText: { fontSize: 12, fontWeight: '800', color: '#FFF' },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: Spacing.md, letterSpacing: -0.2 },
  grid: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.xl },
  toolCard: {
    flex: 1, backgroundColor: Colors.surface, borderWidth: 1.5, borderColor: Colors.border,
    borderRadius: Radius.lg, padding: Spacing.lg, ...Shadows.sm,
  },
  toolIcon: { fontSize: 24, marginBottom: 8 },
  toolLabel: { fontSize: 13, fontWeight: '800', color: Colors.text },
  toolSub: { fontSize: 10, color: Colors.textMuted, marginTop: 2, fontWeight: '500' },
  faqCard: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.lg,
    borderWidth: 1, borderColor: Colors.border, marginBottom: Spacing.md, ...Shadows.sm,
  },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faqQ: { fontSize: 13, fontWeight: '800', color: Colors.text, flex: 1 },
  faqToggle: { fontSize: 10, color: Colors.textMuted },
  faqA: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18, marginTop: Spacing.md, fontWeight: '500' },
});
