import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Platform, KeyboardAvoidingView, Alert
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";

export default function OnboardingScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { user, updateProfile } = useAuth();

  const [step, setStep] = useState(0);
  const [name, setName] = useState(user?.name || "");
  const [age, setAge] = useState(user?.age || "");
  const [gender, setGender] = useState(user?.gender || "");
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const steps = ["name", "age", "gender", "contact"];

  const handleNext = async () => {
    if (step === 0 && !name.trim()) {
      Alert.alert("Error", "Please enter your name");
      return;
    }
    if (step === 1 && !age.trim()) {
      Alert.alert("Error", "Please enter your age");
      return;
    }
    if (step === 2 && !gender) {
      Alert.alert("Error", "Please select your gender");
      return;
    }
    if (step === 3) {
      if (!contactName.trim() || !contactPhone.trim()) {
        Alert.alert("Error", "Please add at least one emergency contact");
        return;
      }
      await updateProfile({
        name,
        age,
        gender,
        emergencyContacts: [{ name: contactName, phone: contactPhone }],
      });
      router.replace("/(tabs)");
      return;
    }
    setStep((s) => s + 1);
  };

  const handleBack = () => {
    if (step === 0) {
      router.back();
    } else {
      setStep((s) => s - 1);
    }
  };

  const genders = [
    { key: "male", label: t("male") },
    { key: "female", label: t("female") },
    { key: "other", label: t("other") },
  ];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: Platform.OS === "web" ? 80 : insets.top + 20, paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.progressRow}>
          {steps.map((_, i) => (
            <View
              key={i}
              style={[
                styles.progressDot,
                { backgroundColor: i <= step ? colors.primary : colors.border, flex: 1 },
              ]}
            />
          ))}
        </View>

        <View style={styles.content}>
          {step === 0 && (
            <>
              <Feather name="user" size={64} color={colors.primary} />
              <Text style={[styles.question, { color: colors.foreground }]}>{t("onboardingName")}</Text>
              <TextInput
                style={[styles.input, { borderColor: colors.primary, color: colors.foreground, backgroundColor: colors.muted }]}
                value={name}
                onChangeText={setName}
                placeholder="Your full name"
                placeholderTextColor={colors.mutedForeground}
                autoFocus
                fontSize={22}
              />
            </>
          )}

          {step === 1 && (
            <>
              <Feather name="calendar" size={64} color={colors.primary} />
              <Text style={[styles.question, { color: colors.foreground }]}>{t("onboardingAge")}</Text>
              <TextInput
                style={[styles.input, { borderColor: colors.primary, color: colors.foreground, backgroundColor: colors.muted }]}
                value={age}
                onChangeText={setAge}
                placeholder="e.g. 65"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="number-pad"
                maxLength={3}
                autoFocus
                fontSize={22}
                textAlign="center"
              />
            </>
          )}

          {step === 2 && (
            <>
              <Feather name="users" size={64} color={colors.primary} />
              <Text style={[styles.question, { color: colors.foreground }]}>{t("onboardingGender")}</Text>
              <View style={styles.genderRow}>
                {genders.map((g) => (
                  <TouchableOpacity
                    key={g.key}
                    onPress={() => setGender(g.key)}
                    style={[
                      styles.genderBtn,
                      {
                        backgroundColor: gender === g.key ? colors.primary : colors.card,
                        borderColor: gender === g.key ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.genderText,
                        { color: gender === g.key ? colors.primaryForeground : colors.foreground },
                      ]}
                    >
                      {g.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}

          {step === 3 && (
            <>
              <Feather name="phone-call" size={64} color={colors.sos} />
              <Text style={[styles.question, { color: colors.foreground }]}>{t("onboardingContact")}</Text>
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.muted }]}
                value={contactName}
                onChangeText={setContactName}
                placeholder="Contact name (e.g. Son, Daughter)"
                placeholderTextColor={colors.mutedForeground}
                autoFocus
                fontSize={18}
              />
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.muted }]}
                value={contactPhone}
                onChangeText={setContactPhone}
                placeholder="Phone number"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="phone-pad"
                maxLength={13}
                fontSize={18}
              />
            </>
          )}
        </View>

        <View style={styles.btnRow}>
          {step > 0 && (
            <TouchableOpacity
              onPress={handleBack}
              style={[styles.backBtn, { borderColor: colors.border }]}
            >
              <Feather name="arrow-left" size={24} color={colors.foreground} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={handleNext}
            style={[styles.nextBtn, { backgroundColor: colors.primary, flex: 1 }]}
          >
            <Text style={styles.nextText}>
              {step === steps.length - 1 ? t("finish") : t("next")}
            </Text>
            <Feather name="arrow-right" size={24} color="#fff" />
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24, gap: 28 },
  progressRow: { flexDirection: "row", gap: 8, height: 6, borderRadius: 4, overflow: "hidden" },
  progressDot: { height: 6, borderRadius: 4 },
  content: { flex: 1, alignItems: "center", justifyContent: "center", gap: 24, minHeight: 300 },
  question: { fontSize: 26, fontWeight: "800", textAlign: "center" },
  input: { width: "100%", borderWidth: 2, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 18, fontSize: 22 },
  genderRow: { width: "100%", gap: 14 },
  genderBtn: { padding: 20, borderRadius: 14, borderWidth: 2, alignItems: "center" },
  genderText: { fontSize: 22, fontWeight: "700" },
  btnRow: { flexDirection: "row", gap: 12, alignItems: "center" },
  backBtn: { width: 64, height: 64, borderRadius: 14, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  nextBtn: { height: 64, borderRadius: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  nextText: { color: "#fff", fontSize: 22, fontWeight: "700" },
});
