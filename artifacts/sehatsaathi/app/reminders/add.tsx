import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, Platform, KeyboardAvoidingView
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useReminders } from "@/context/RemindersContext";

const FREQUENCIES = [
  { value: 1, label: "Once / Day", times: 1 },
  { value: 2, label: "Twice / Day", times: 2 },
  { value: 3, label: "3x / Day", times: 3 },
  { value: 4, label: "4x / Day", times: 4 },
  { value: 5, label: "5x / Day", times: 5 },
];

function generateEvenTimes(count: number): string[] {
  const wakeHour = 8;
  const sleepHour = 22;
  const totalHours = sleepHour - wakeHour;
  const interval = Math.floor(totalHours / (count - 1 || 1));
  const times: string[] = [];
  for (let i = 0; i < count; i++) {
    const hour = wakeHour + i * interval;
    times.push(`${String(hour).padStart(2, "0")}:00`);
  }
  return times.slice(0, count);
}

export default function AddReminderScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { addReminder } = useReminders();

  const [medName, setMedName] = useState("");
  const [frequency, setFrequency] = useState(1);
  const [times, setTimes] = useState<string[]>(["08:00"]);
  const [stockCount, setStockCount] = useState("30");
  const [loading, setLoading] = useState(false);

  const handleFrequencySelect = (freq: number) => {
    setFrequency(freq);
    setTimes(generateEvenTimes(freq));
  };

  const updateTime = (index: number, value: string) => {
    const updated = [...times];
    updated[index] = value;
    setTimes(updated);
  };

  const handleSave = async () => {
    if (!medName.trim()) {
      Alert.alert("Error", "Please enter medicine name");
      return;
    }
    setLoading(true);
    try {
      await addReminder({
        medName: medName.trim(),
        times,
        frequency,
        stockCount: parseInt(stockCount) || 30,
      });
      Alert.alert("Success", `Reminder added for ${medName}`, [
        { text: "OK", onPress: () => router.back() },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: Platform.OS === "web" ? 67 : insets.top + 16 }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={28} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>{t("addReminder")}</Text>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Medicine Name */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>{t("medName")}</Text>
          <TextInput
            style={[styles.input, { borderColor: colors.primary, color: colors.foreground, backgroundColor: colors.muted }]}
            value={medName}
            onChangeText={setMedName}
            placeholder="e.g. Paracetamol 500mg"
            placeholderTextColor={colors.mutedForeground}
            autoFocus
            fontSize={20}
          />
        </View>

        {/* Frequency */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>{t("frequency")}</Text>
          <View style={styles.freqGrid}>
            {FREQUENCIES.map((f) => (
              <TouchableOpacity
                key={f.value}
                onPress={() => handleFrequencySelect(f.value)}
                style={[
                  styles.freqBtn,
                  {
                    backgroundColor: frequency === f.value ? colors.primary : colors.card,
                    borderColor: frequency === f.value ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.freqText,
                    { color: frequency === f.value ? "#fff" : colors.foreground },
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Times */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>{t("time")}</Text>
          {times.map((time, idx) => (
            <View key={idx} style={styles.timeRow}>
              <View style={[styles.timeLabel, { backgroundColor: colors.primaryLight }]}>
                <Text style={[styles.timeLabelText, { color: colors.primary }]}>
                  Dose {idx + 1}
                </Text>
              </View>
              <TextInput
                style={[styles.timeInput, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.muted }]}
                value={time}
                onChangeText={(v) => updateTime(idx, v)}
                placeholder="HH:MM"
                placeholderTextColor={colors.mutedForeground}
                maxLength={5}
                fontSize={20}
              />
            </View>
          ))}
        </View>

        {/* Stock Count */}
        <View style={styles.field}>
          <Text style={[styles.label, { color: colors.foreground }]}>{t("stockCount")}</Text>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.muted }]}
            value={stockCount}
            onChangeText={setStockCount}
            placeholder="30"
            placeholderTextColor={colors.mutedForeground}
            keyboardType="number-pad"
            maxLength={4}
            fontSize={20}
          />
          <Text style={[styles.hint, { color: colors.mutedForeground }]}>
            You'll get alerted when stock reaches 1
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleSave}
          disabled={loading}
          style={[styles.saveBtn, { backgroundColor: colors.primary }]}
        >
          <Feather name="check-circle" size={26} color="#fff" />
          <Text style={styles.saveBtnText}>{t("save")}</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 20,
    gap: 12,
  },
  backBtn: { padding: 8 },
  headerTitle: { fontSize: 24, fontWeight: "800", color: "#fff" },
  container: { padding: 20, gap: 24 },
  field: { gap: 10 },
  label: { fontSize: 18, fontWeight: "700" },
  input: { borderWidth: 2, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14 },
  freqGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  freqBtn: { paddingHorizontal: 20, paddingVertical: 16, borderRadius: 14, borderWidth: 2 },
  freqText: { fontSize: 17, fontWeight: "700" },
  timeRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  timeLabel: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10 },
  timeLabelText: { fontSize: 15, fontWeight: "700" },
  timeInput: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    textAlign: "center",
    letterSpacing: 4,
  },
  hint: { fontSize: 14 },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 20,
    borderRadius: 16,
    marginTop: 8,
  },
  saveBtnText: { color: "#fff", fontSize: 22, fontWeight: "800" },
});
