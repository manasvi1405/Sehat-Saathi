import React from "react";
import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Platform } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useReminders } from "@/context/RemindersContext";
import ReminderCard from "@/components/ReminderCard";
import VoiceButton from "@/components/VoiceButton";

export default function RemindersScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { reminders } = useReminders();

  const voiceText = reminders.length > 0
    ? `You have ${reminders.length} reminders. ${reminders.map((r) => `${r.medName} at ${r.times.join(" and ")}`).join(". ")}`
    : "No reminders set up yet.";

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: Platform.OS === "web" ? 67 : insets.top + 16 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>{t("reminders")}</Text>
          <View style={styles.headerActions}>
            <VoiceButton textToSpeak={voiceText} />
            <TouchableOpacity
              onPress={() => router.push("/reminders/add" as any)}
              style={[styles.addBtn, { backgroundColor: "rgba(255,255,255,0.25)" }]}
            >
              <Feather name="plus" size={26} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
        <Text style={styles.headerSub}>{reminders.length} total reminders</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 80 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {reminders.length === 0 ? (
          <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="clock" size={60} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>No Reminders Yet</Text>
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Add a medicine reminder or scan a prescription to create reminders automatically.
            </Text>
            <TouchableOpacity
              onPress={() => router.push("/reminders/add" as any)}
              style={[styles.emptyBtn, { backgroundColor: colors.primary }]}
            >
              <Feather name="plus" size={20} color="#fff" />
              <Text style={styles.emptyBtnText}>{t("addReminder")}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          reminders.map((r) => <ReminderCard key={r.id} reminder={r} />)
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20, gap: 8 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: { fontSize: 28, fontWeight: "800", color: "#fff" },
  headerSub: { fontSize: 16, color: "rgba(255,255,255,0.75)" },
  headerActions: { flexDirection: "row", gap: 10, alignItems: "center" },
  addBtn: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  list: { padding: 16, gap: 0 },
  emptyState: {
    alignItems: "center",
    padding: 40,
    borderRadius: 20,
    borderWidth: 1,
    gap: 16,
    marginTop: 20,
    borderStyle: "dashed",
  },
  emptyTitle: { fontSize: 24, fontWeight: "800" },
  emptyText: { fontSize: 18, textAlign: "center", lineHeight: 26 },
  emptyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 8,
  },
  emptyBtnText: { color: "#fff", fontSize: 18, fontWeight: "700" },
});
