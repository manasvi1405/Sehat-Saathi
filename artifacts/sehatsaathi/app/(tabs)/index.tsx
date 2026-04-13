import React from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity, Platform, Alert
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useReminders } from "@/context/RemindersContext";
import { useActivity } from "@/context/ActivityContext";
import VoiceButton from "@/components/VoiceButton";
import SOSButton from "@/components/SOSButton";
import ReminderCard from "@/components/ReminderCard";

function getGreeting(t: (k: string) => string): string {
  const hour = new Date().getHours();
  if (hour < 12) return t("greeting_morning");
  if (hour < 17) return t("greeting_afternoon");
  return t("greeting_evening");
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const { reminders, getLowStockReminders } = useReminders();
  const { activities } = useActivity();

  const greeting = getGreeting(t);
  const todayReminders = reminders.filter((r) => r.status !== "taken" || r.status === "active");

  const handleLogout = () => {
    Alert.alert("Logout", "Are you sure you want to logout?", [
      { text: "Cancel", style: "cancel" },
      { text: "Logout", style: "destructive", onPress: () => logout() },
    ]);
  };
  const lowStockItems = getLowStockReminders();
  const recentActivities = activities.slice(0, 3);

  const voiceText = `${greeting} ${user?.name || ""}. You have ${todayReminders.length} reminders today. ${lowStockItems.length > 0 ? `Low stock alert for ${lowStockItems.map((r) => r.medName).join(", ")}.` : ""}`;

  const quickActions = [
    { icon: "camera", label: t("scanPrescription"), route: "/scan/prescription", color: colors.primary },
    { icon: "activity", label: t("scanMedicine"), route: "/scan/medicine", color: colors.accent },
    { icon: "file-text", label: t("scanReport"), route: "/scan/report", color: "#7C3AED" },
    { icon: "plus-circle", label: t("addReminder"), route: "/reminders/add", color: colors.success },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            paddingTop: Platform.OS === "web" ? 80 : insets.top + 16,
            paddingBottom: Platform.OS === "web" ? 100 : insets.bottom + 100,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.primary }]}>
          <View style={styles.headerTop}>
            <View style={styles.greetingBlock}>
              <Text style={styles.greeting}>{greeting},</Text>
              <Text style={styles.userName} numberOfLines={1}>
                {user?.name || "Friend"}
              </Text>
            </View>
            <View style={styles.headerActions}>
              <VoiceButton textToSpeak={voiceText} />
              <TouchableOpacity onPress={handleLogout} style={[styles.logoutIconBtn, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
                <Feather name="log-out" size={22} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          {lowStockItems.length > 0 && (
            <View style={[styles.alertBanner, { backgroundColor: "rgba(245,158,11,0.25)", borderColor: colors.warning }]}>
              <Feather name="alert-circle" size={18} color={colors.warning} />
              <Text style={[styles.alertText, { color: colors.warning }]}>
                {t("lowStock")}: {lowStockItems.map((r) => r.medName).join(", ")}
              </Text>
            </View>
          )}
        </View>

        {/* SOS + Quick Actions */}
        <View style={styles.section}>
          <View style={styles.sosRow}>
            <SOSButton />
            <Text style={[styles.sosLabel, { color: colors.sos }]}>Emergency Help</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t("quickActions")}</Text>
          <View style={styles.actionsGrid}>
            {quickActions.map((action) => (
              <TouchableOpacity
                key={action.label}
                onPress={() => router.push(action.route as any)}
                style={[styles.actionCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                activeOpacity={0.8}
              >
                <View style={[styles.actionIcon, { backgroundColor: `${action.color}20` }]}>
                  <Feather name={action.icon as any} size={28} color={action.color} />
                </View>
                <Text style={[styles.actionLabel, { color: colors.foreground }]} numberOfLines={2}>
                  {action.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Today's Reminders */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t("todayReminders")}</Text>
            <TouchableOpacity onPress={() => router.push("/reminders/add" as any)}>
              <Feather name="plus" size={24} color={colors.primary} />
            </TouchableOpacity>
          </View>
          {reminders.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="clock" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                No reminders yet. Add one!
              </Text>
            </View>
          ) : (
            reminders.map((r) => <ReminderCard key={r.id} reminder={r} />)
          )}
        </View>

        {/* Recent Activity */}
        {recentActivities.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>{t("recentActivity")}</Text>
            {recentActivities.map((activity) => (
              <View
                key={activity.id}
                style={[styles.activityItem, { backgroundColor: colors.card, borderColor: colors.border }]}
              >
                <View style={[styles.activityIcon, { backgroundColor: colors.primaryLight }]}>
                  <Feather
                    name={
                      activity.type === "prescription"
                        ? "file-text"
                        : activity.type === "medicine"
                        ? "activity"
                        : "bar-chart-2"
                    }
                    size={20}
                    color={colors.primary}
                  />
                </View>
                <View style={styles.activityInfo}>
                  <Text style={[styles.activityTitle, { color: colors.foreground }]}>{activity.title}</Text>
                  <Text style={[styles.activitySub, { color: colors.mutedForeground }]}>{activity.subtitle}</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 16, gap: 20 },
  header: {
    borderRadius: 20,
    padding: 20,
    gap: 12,
  },
  headerTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logoutIconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  greetingBlock: { flex: 1, gap: 2 },
  greeting: { fontSize: 18, color: "rgba(255,255,255,0.8)", fontWeight: "500" },
  userName: { fontSize: 28, fontWeight: "800", color: "#fff" },
  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  alertText: { fontSize: 15, fontWeight: "600", flex: 1 },
  section: { gap: 14 },
  sectionTitle: { fontSize: 22, fontWeight: "800" },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sosRow: { alignItems: "center", gap: 10 },
  sosLabel: { fontSize: 14, fontWeight: "700", letterSpacing: 0.5 },
  actionsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  actionCard: {
    width: "47%",
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    gap: 10,
    minHeight: 110,
    justifyContent: "center",
  },
  actionIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: "center",
    justifyContent: "center",
  },
  actionLabel: { fontSize: 16, fontWeight: "700", textAlign: "center" },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
    borderRadius: 16,
    borderWidth: 1,
    gap: 12,
    borderStyle: "dashed",
  },
  emptyText: { fontSize: 18, textAlign: "center" },
  activityItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
  },
  activityIcon: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  activityInfo: { flex: 1, gap: 4 },
  activityTitle: { fontSize: 18, fontWeight: "700" },
  activitySub: { fontSize: 14 },
});
