import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

export interface Reminder {
  id: string;
  medName: string;
  times: string[];
  frequency: number;
  stockCount: number;
  status: "active" | "taken" | "skipped";
  createdAt: string;
  lastTaken?: string;
  fromPrescription?: boolean;
}

interface RemindersContextType {
  reminders: Reminder[];
  addReminder: (reminder: Omit<Reminder, "id" | "createdAt" | "status">) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
  markTaken: (id: string) => Promise<void>;
  markSkipped: (id: string) => Promise<void>;
  decrementStock: (id: string) => Promise<void>;
  getLowStockReminders: () => Reminder[];
}

const RemindersContext = createContext<RemindersContextType | null>(null);

const generateId = () => Date.now().toString() + Math.random().toString(36).substr(2, 9);

function scheduleReminderSound(reminder: Reminder) {
  if (Platform.OS !== "web") return;
  reminder.times.forEach((timeStr) => {
    const [hours, minutes] = timeStr.split(":").map(Number);
    const now = new Date();
    const target = new Date();
    target.setHours(hours, minutes, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);
    const delay = target.getTime() - now.getTime();
    if (delay < 86400000) {
      setTimeout(() => {
        if ("speechSynthesis" in window) {
          const msg = new SpeechSynthesisUtterance(`Time to take ${reminder.medName}`);
          window.speechSynthesis.speak(msg);
        }
        if ("vibrate" in navigator) navigator.vibrate([500, 200, 500]);
      }, delay);
    }
  });
}

export function RemindersProvider({ children }: { children: ReactNode }) {
  const [reminders, setReminders] = useState<Reminder[]>([]);

  useEffect(() => {
    loadReminders();
  }, []);

  const loadReminders = async () => {
    try {
      const stored = await AsyncStorage.getItem("@sehatsaathi_reminders");
      if (stored) {
        const parsed: Reminder[] = JSON.parse(stored);
        setReminders(parsed);
        parsed.forEach(scheduleReminderSound);
      }
    } catch (e) {
      console.error("Error loading reminders", e);
    }
  };

  const saveReminders = async (updated: Reminder[]) => {
    await AsyncStorage.setItem("@sehatsaathi_reminders", JSON.stringify(updated));
    setReminders(updated);
  };

  const addReminder = async (reminderData: Omit<Reminder, "id" | "createdAt" | "status">) => {
    const newReminder: Reminder = {
      ...reminderData,
      id: generateId(),
      createdAt: new Date().toISOString(),
      status: "active",
    };
    const updated = [...reminders, newReminder];
    await saveReminders(updated);
    scheduleReminderSound(newReminder);
  };

  const deleteReminder = async (id: string) => {
    setReminders((prev) => {
      const updated = prev.filter((r) => r.id !== id);
      AsyncStorage.setItem("@sehatsaathi_reminders", JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  };

  const markTaken = async (id: string) => {
    setReminders((prev) => {
      const updated = prev.map((r) =>
        r.id === id
          ? { ...r, status: "taken" as const, lastTaken: new Date().toISOString(), stockCount: Math.max(0, r.stockCount - 1) }
          : r
      );
      AsyncStorage.setItem("@sehatsaathi_reminders", JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  };

  const markSkipped = async (id: string) => {
    setReminders((prev) => {
      const updated = prev.map((r) =>
        r.id === id ? { ...r, status: "skipped" as const } : r
      );
      AsyncStorage.setItem("@sehatsaathi_reminders", JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  };

  const decrementStock = async (id: string) => {
    const updated = reminders.map((r) =>
      r.id === id ? { ...r, stockCount: Math.max(0, r.stockCount - 1) } : r
    );
    await saveReminders(updated);
  };

  const getLowStockReminders = () => reminders.filter((r) => r.stockCount <= 1 && r.status === "active");

  return (
    <RemindersContext.Provider value={{ reminders, addReminder, deleteReminder, markTaken, markSkipped, decrementStock, getLowStockReminders }}>
      {children}
    </RemindersContext.Provider>
  );
}

export function useReminders() {
  const ctx = useContext(RemindersContext);
  if (!ctx) throw new Error("useReminders must be used inside RemindersProvider");
  return ctx;
}
