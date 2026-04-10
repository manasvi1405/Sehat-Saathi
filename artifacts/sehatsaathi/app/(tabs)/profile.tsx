import React, { useState } from "react";
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  TextInput, Platform, Alert
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useLanguage, Language } from "@/context/LanguageContext";
import { useAuth } from "@/context/AuthContext";

const LANGUAGES: { code: Language; label: string }[] = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिंदी" },
  { code: "mr", label: "मराठी" },
  { code: "ta", label: "தமிழ்" },
  { code: "bn", label: "বাংলা" },
];

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, language, setLanguage } = useLanguage();
  const { user, updateProfile, logout } = useAuth();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [age, setAge] = useState(user?.age || "");
  const [contacts, setContacts] = useState(user?.emergencyContacts || []);
  const [newContactName, setNewContactName] = useState("");
  const [newContactPhone, setNewContactPhone] = useState("");

  const handleSave = async () => {
    await updateProfile({ name, age, emergencyContacts: contacts });
    setEditing(false);
  };

  const addContact = () => {
    if (!newContactName.trim() || !newContactPhone.trim()) {
      Alert.alert("Error", "Enter contact name and phone");
      return;
    }
    setContacts([...contacts, { name: newContactName, phone: newContactPhone }]);
    setNewContactName("");
    setNewContactPhone("");
  };

  const removeContact = (idx: number) => {
    setContacts(contacts.filter((_, i) => i !== idx));
  };

  const handleLogout = () => {
    Alert.alert(t("logout"), "Are you sure you want to logout?", [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("logout"),
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/login");
        },
      },
    ]);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { backgroundColor: colors.primary, paddingTop: Platform.OS === "web" ? 67 : insets.top + 16 }]}>
        <View style={styles.headerRow}>
          <Text style={styles.headerTitle}>{t("profile")}</Text>
          <TouchableOpacity
            onPress={editing ? handleSave : () => setEditing(true)}
            style={[styles.editBtn, { backgroundColor: "rgba(255,255,255,0.25)" }]}
          >
            <Feather name={editing ? "check" : "edit-2"} size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 80 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Avatar */}
        <View style={styles.avatarSection}>
          <View style={[styles.avatar, { backgroundColor: colors.primaryLight }]}>
            <Feather name="user" size={48} color={colors.primary} />
          </View>
          <Text style={[styles.displayName, { color: colors.foreground }]}>
            {user?.name || "Your Name"}
          </Text>
          <Text style={[styles.displayPhone, { color: colors.mutedForeground }]}>{user?.phone}</Text>
        </View>

        {/* Info Fields */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t("name")}</Text>
          {editing ? (
            <TextInput
              style={[styles.input, { borderColor: colors.primary, color: colors.foreground, backgroundColor: colors.muted }]}
              value={name}
              onChangeText={setName}
              fontSize={20}
            />
          ) : (
            <Text style={[styles.fieldValue, { color: colors.foreground }]}>{user?.name || "—"}</Text>
          )}

          <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t("age")}</Text>
          {editing ? (
            <TextInput
              style={[styles.input, { borderColor: colors.primary, color: colors.foreground, backgroundColor: colors.muted }]}
              value={age}
              onChangeText={setAge}
              keyboardType="number-pad"
              maxLength={3}
              fontSize={20}
            />
          ) : (
            <Text style={[styles.fieldValue, { color: colors.foreground }]}>{user?.age || "—"}</Text>
          )}

          <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t("gender")}</Text>
          <Text style={[styles.fieldValue, { color: colors.foreground }]}>{user?.gender || "—"}</Text>
        </View>

        {/* Language */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t("language")}</Text>
          <View style={styles.langRow}>
            {LANGUAGES.map((lang) => (
              <TouchableOpacity
                key={lang.code}
                onPress={() => setLanguage(lang.code)}
                style={[
                  styles.langChip,
                  {
                    backgroundColor: language === lang.code ? colors.primary : colors.muted,
                    borderColor: language === lang.code ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.langChipText,
                    { color: language === lang.code ? "#fff" : colors.foreground },
                  ]}
                >
                  {lang.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Emergency Contacts */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.contactHeader}>
            <Feather name="phone-call" size={22} color={colors.sos} />
            <Text style={[styles.cardTitle, { color: colors.foreground }]}>{t("emergencyContacts")}</Text>
          </View>
          {contacts.map((c, i) => (
            <View key={i} style={[styles.contactRow, { borderColor: colors.border }]}>
              <View style={[styles.contactIcon, { backgroundColor: colors.sosLight }]}>
                <Feather name="user" size={18} color={colors.sos} />
              </View>
              <View style={styles.contactInfo}>
                <Text style={[styles.contactName, { color: colors.foreground }]}>{c.name}</Text>
                <Text style={[styles.contactPhone, { color: colors.mutedForeground }]}>{c.phone}</Text>
              </View>
              {editing && (
                <TouchableOpacity onPress={() => removeContact(i)}>
                  <Feather name="trash-2" size={20} color={colors.destructive} />
                </TouchableOpacity>
              )}
            </View>
          ))}
          {editing && (
            <View style={styles.addContactForm}>
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.muted }]}
                value={newContactName}
                onChangeText={setNewContactName}
                placeholder="Contact name"
                placeholderTextColor={colors.mutedForeground}
                fontSize={18}
              />
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.foreground, backgroundColor: colors.muted }]}
                value={newContactPhone}
                onChangeText={setNewContactPhone}
                placeholder="Phone number"
                placeholderTextColor={colors.mutedForeground}
                keyboardType="phone-pad"
                fontSize={18}
              />
              <TouchableOpacity
                onPress={addContact}
                style={[styles.addBtn, { backgroundColor: colors.primary }]}
              >
                <Feather name="plus" size={20} color="#fff" />
                <Text style={styles.addBtnText}>{t("addContact")}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Logout */}
        <TouchableOpacity
          onPress={handleLogout}
          style={[styles.logoutBtn, { backgroundColor: colors.sosLight, borderColor: colors.sos }]}
        >
          <Feather name="log-out" size={22} color={colors.sos} />
          <Text style={[styles.logoutText, { color: colors.sos }]}>{t("logout")}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  headerTitle: { fontSize: 28, fontWeight: "800", color: "#fff" },
  editBtn: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  container: { padding: 16, gap: 16 },
  avatarSection: { alignItems: "center", paddingVertical: 16, gap: 8 },
  avatar: { width: 90, height: 90, borderRadius: 45, alignItems: "center", justifyContent: "center" },
  displayName: { fontSize: 26, fontWeight: "800" },
  displayPhone: { fontSize: 17 },
  card: { borderRadius: 16, borderWidth: 1, padding: 18, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  fieldValue: { fontSize: 20, fontWeight: "600", paddingBottom: 8 },
  input: { borderWidth: 1.5, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12 },
  langRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  langChip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20, borderWidth: 1.5 },
  langChipText: { fontSize: 16, fontWeight: "700" },
  contactHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  contactRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 10, borderTopWidth: 1 },
  contactIcon: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  contactInfo: { flex: 1 },
  contactName: { fontSize: 18, fontWeight: "700" },
  contactPhone: { fontSize: 16 },
  addContactForm: { gap: 10, paddingTop: 10 },
  addBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 12 },
  addBtnText: { color: "#fff", fontSize: 18, fontWeight: "700" },
  logoutBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 18, borderRadius: 16, borderWidth: 2 },
  logoutText: { fontSize: 20, fontWeight: "700" },
});
