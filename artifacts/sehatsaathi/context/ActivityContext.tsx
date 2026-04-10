import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type ActivityType = "prescription" | "medicine" | "report";

export interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  subtitle: string;
  createdAt: string;
  data?: Record<string, unknown>;
}

interface ActivityContextType {
  activities: Activity[];
  addActivity: (activity: Omit<Activity, "id" | "createdAt">) => Promise<void>;
  deleteActivity: (id: string) => Promise<void>;
}

const ActivityContext = createContext<ActivityContextType | null>(null);

const generateId = () => Date.now().toString() + Math.random().toString(36).substr(2, 9);

export function ActivityProvider({ children }: { children: ReactNode }) {
  const [activities, setActivities] = useState<Activity[]>([]);

  useEffect(() => {
    AsyncStorage.getItem("@sehatsaathi_activities").then((stored) => {
      if (stored) setActivities(JSON.parse(stored));
    });
  }, []);

  const saveActivities = async (updated: Activity[]) => {
    await AsyncStorage.setItem("@sehatsaathi_activities", JSON.stringify(updated));
    setActivities(updated);
  };

  const addActivity = async (activityData: Omit<Activity, "id" | "createdAt">) => {
    const newActivity: Activity = {
      ...activityData,
      id: generateId(),
      createdAt: new Date().toISOString(),
    };
    const updated = [newActivity, ...activities].slice(0, 20);
    await saveActivities(updated);
  };

  const deleteActivity = async (id: string) => {
    await saveActivities(activities.filter((a) => a.id !== id));
  };

  return (
    <ActivityContext.Provider value={{ activities, addActivity, deleteActivity }}>
      {children}
    </ActivityContext.Provider>
  );
}

export function useActivity() {
  const ctx = useContext(ActivityContext);
  if (!ctx) throw new Error("useActivity must be used inside ActivityProvider");
  return ctx;
}
