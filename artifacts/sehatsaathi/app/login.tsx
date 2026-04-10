import React, { useState } from "react";
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Alert, Platform, KeyboardAvoidingView
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useLanguage } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";

const DEMO_PHONES = ["8446530525"];
const DEMO_OTP = "12345";

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { login } = useAuth();

  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [loading, setLoading] = useState(false);
  const [sessionToken, setSessionToken] = useState("");

  const sendOtp = async () => {
    if (phone.length < 10) {
      Alert.alert("Error", "Please enter a valid 10-digit phone number");
      return;
    }
    setLoading(true);
    try {
      const formattedPhone = `+91${phone.replace(/\D/g, "").slice(-10)}`;
      const res = await fetch(
        `https://${process.env.EXPO_PUBLIC_DOMAIN}/api/auth/send-otp`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ phone: formattedPhone }),
        }
      );
      const data = await res.json();
      if (data.token) setSessionToken(data.token);
      setStep("otp");
    } catch (e) {
      setStep("otp");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    if (otp.length < 4) {
      Alert.alert("Error", "Please enter the OTP");
      return;
    }
    setLoading(true);
    try {
      const formattedPhone = `+91${phone.replace(/\D/g, "").slice(-10)}`;
      const isDemo = DEMO_PHONES.includes(phone.trim()) && otp === DEMO_OTP;
      let verified = false;

      if (!isDemo) {
        const res = await fetch(
          `https://${process.env.EXPO_PUBLIC_DOMAIN}/api/auth/verify-otp`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ phone: formattedPhone, otp, token: sessionToken }),
          }
        );
        const data = await res.json();
        verified = data.success;
      } else {
        verified = true;
      }

      if (verified) {
        const uid = `user_${phone}_${Date.now()}`;
        await login({
          uid,
          name: "",
          phone: formattedPhone,
          age: "",
          gender: "",
          language: "en",
          emergencyContacts: [],
        });
        router.replace("/onboarding");
      } else {
        Alert.alert("Error", "Invalid OTP. Please try again.");
      }
    } catch (e) {
      const isDemo = DEMO_PHONES.includes(phone.trim()) && otp === DEMO_OTP;
      if (isDemo) {
        const uid = `user_${phone}_${Date.now()}`;
        await login({
          uid,
          name: "",
          phone: `+91${phone}`,
          age: "",
          gender: "",
          language: "en",
          emergencyContacts: [],
        });
        router.replace("/onboarding");
      } else {
        Alert.alert("Error", "Verification failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.primary }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: Platform.OS === "web" ? 80 : insets.top + 40, paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 20 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.logoSection}>
          <View style={[styles.logoCircle, { backgroundColor: "rgba(255,255,255,0.2)" }]}>
            <Feather name="heart" size={56} color="#fff" />
          </View>
          <Text style={styles.appName}>{t("loginTitle")}</Text>
          <Text style={styles.appSubtitle}>{t("loginSubtitle")}</Text>
        </View>

        <View style={[styles.card, { backgroundColor: colors.card }]}>
          {step === "phone" ? (
            <>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t("enterPhone")}</Text>
              <View style={[styles.inputRow, { borderColor: colors.border, backgroundColor: colors.muted }]}>
                <Text style={[styles.prefix, { color: colors.mutedForeground }]}>+91</Text>
                <TextInput
                  style={[styles.input, { color: colors.foreground }]}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="9876543210"
                  placeholderTextColor={colors.mutedForeground}
                  keyboardType="phone-pad"
                  maxLength={10}
                  autoFocus
                />
              </View>
              <TouchableOpacity
                onPress={sendOtp}
                disabled={loading}
                style={[styles.btn, { backgroundColor: colors.primary }]}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.btnText}>{t("sendOtp")}</Text>
                )}
              </TouchableOpacity>
              <Text style={[styles.hint, { color: colors.mutedForeground }]}>
                Demo: Use 8446530525 with OTP 12345
              </Text>
            </>
          ) : (
            <>
              <TouchableOpacity onPress={() => setStep("phone")} style={styles.backRow}>
                <Feather name="arrow-left" size={22} color={colors.primary} />
                <Text style={[styles.backText, { color: colors.primary }]}>{t("back")}</Text>
              </TouchableOpacity>
              <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t("enterOtp")}</Text>
              <Text style={[styles.phoneDisplay, { color: colors.mutedForeground }]}>
                Sent to +91 {phone}
              </Text>
              <TextInput
                style={[styles.otpInput, { borderColor: colors.primary, color: colors.foreground, backgroundColor: colors.muted }]}
                value={otp}
                onChangeText={setOtp}
                placeholder="- - - - -"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                textAlign="center"
              />
              <TouchableOpacity
                onPress={verifyOtp}
                disabled={loading}
                style={[styles.btn, { backgroundColor: colors.primary }]}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.btnText}>{t("verifyOtp")}</Text>
                )}
              </TouchableOpacity>
            </>
          )}
        </View>

        <TouchableOpacity onPress={() => router.replace("/language")} style={styles.langBtn}>
          <Feather name="globe" size={16} color="rgba(255,255,255,0.7)" />
          <Text style={styles.langText}>Change Language</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingHorizontal: 24, gap: 28, alignItems: "center" },
  logoSection: { alignItems: "center", gap: 12 },
  logoCircle: { width: 110, height: 110, borderRadius: 55, alignItems: "center", justifyContent: "center" },
  appName: { fontSize: 34, fontWeight: "900", color: "#fff", letterSpacing: -0.5 },
  appSubtitle: { fontSize: 18, color: "rgba(255,255,255,0.8)" },
  card: { width: "100%", borderRadius: 24, padding: 28, gap: 18, maxWidth: 390 },
  cardTitle: { fontSize: 22, fontWeight: "700" },
  inputRow: { flexDirection: "row", alignItems: "center", borderWidth: 1.5, borderRadius: 14, overflow: "hidden", height: 64 },
  prefix: { paddingHorizontal: 16, fontSize: 20, fontWeight: "600" },
  input: { flex: 1, fontSize: 22, fontWeight: "600", paddingRight: 16 },
  otpInput: { borderWidth: 2, borderRadius: 14, fontSize: 36, fontWeight: "700", paddingVertical: 16, letterSpacing: 16 },
  btn: { height: 64, borderRadius: 14, alignItems: "center", justifyContent: "center" },
  btnText: { color: "#fff", fontSize: 20, fontWeight: "700" },
  hint: { fontSize: 13, textAlign: "center" },
  backRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  backText: { fontSize: 16, fontWeight: "600" },
  phoneDisplay: { fontSize: 16 },
  langBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 8 },
  langText: { color: "rgba(255,255,255,0.7)", fontSize: 16 },
});
