import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, Alert } from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useReminders, Reminder } from "@/context/RemindersContext";

interface ReminderCardProps {
  reminder: Reminder;
}

export default function ReminderCard({ reminder }: ReminderCardProps) {
  const colors = useColors();
  const { t } = useLanguage();
  const { markTaken, markSkipped, deleteReminder } = useReminders();

  const isLowStock = reminder.stockCount <= 1;

  const handleTaken = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    markTaken(reminder.id);
  };

  const handleSkip = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    markSkipped(reminder.id);
  };

  const handleDelete = () => {
    Alert.alert(t("delete"), `Delete "${reminder.medName}"?`, [
      { text: t("cancel"), style: "cancel" },
      { text: t("delete"), style: "destructive", onPress: () => deleteReminder(reminder.id) },
    ]);
  };

  const statusColor =
    reminder.status === "taken"
      ? colors.success
      : reminder.status === "skipped"
      ? colors.mutedForeground
      : colors.primary;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: isLowStock ? colors.warning : colors.border,
          borderWidth: isLowStock ? 2 : 1,
        },
      ]}
    >
      <View style={styles.row}>
        <View style={[styles.dot, { backgroundColor: statusColor }]} />
        <View style={styles.info}>
          <Text style={[styles.medName, { color: colors.foreground }]}>{reminder.medName}</Text>
          <Text style={[styles.times, { color: colors.mutedForeground }]}>
            {reminder.times.join(" | ")}
          </Text>
          {isLowStock && (
            <Text style={[styles.lowStock, { color: colors.warning }]}>
              {t("lowStock")} — {t("stockCount")}: {reminder.stockCount}
            </Text>
          )}
        </View>
        <TouchableOpacity onPress={handleDelete} style={styles.deleteBtn}>
          <Feather name="trash-2" size={18} color={colors.destructive} />
        </TouchableOpacity>
      </View>

      {reminder.status === "active" && (
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={handleTaken}
            style={[styles.actionBtn, { backgroundColor: colors.success }]}
          >
            <Feather name="check" size={18} color="#fff" />
            <Text style={styles.actionText}>{t("taken")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleSkip}
            style={[styles.actionBtn, { backgroundColor: colors.muted, borderWidth: 1, borderColor: colors.border }]}
          >
            <Feather name="skip-forward" size={18} color={colors.mutedForeground} />
            <Text style={[styles.actionText, { color: colors.mutedForeground }]}>{t("skip")}</Text>
          </TouchableOpacity>
        </View>
      )}

      {reminder.status === "taken" && (
        <View style={[styles.statusBadge, { backgroundColor: colors.successLight }]}>
          <Feather name="check-circle" size={14} color={colors.success} />
          <Text style={[styles.statusText, { color: colors.success }]}>{t("taken")}</Text>
        </View>
      )}

      {reminder.status === "skipped" && (
        <View style={[styles.statusBadge, { backgroundColor: colors.muted }]}>
          <Feather name="minus-circle" size={14} color={colors.mutedForeground} />
          <Text style={[styles.statusText, { color: colors.mutedForeground }]}>{t("skip")}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    gap: 12,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  info: {
    flex: 1,
    gap: 4,
  },
  medName: {
    fontSize: 20,
    fontWeight: "700",
  },
  times: {
    fontSize: 16,
  },
  lowStock: {
    fontSize: 14,
    fontWeight: "600",
  },
  deleteBtn: {
    padding: 8,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  actionText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: "600",
  },
});
