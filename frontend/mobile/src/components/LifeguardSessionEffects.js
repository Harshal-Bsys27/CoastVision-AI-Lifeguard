import { useCallback, useEffect, useRef } from "react";
import { Alert } from "react-native";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import { useNavigation } from "@react-navigation/native";
import { useApiContext } from "../context/ApiContext";
import { useLifeguardAlertStream } from "../hooks/useLifeguardAlertStream";
import { useLifeguardHeartbeat } from "../hooks/useLifeguardHeartbeat";
import { useRefreshOnForeground } from "../hooks/useRefreshOnForeground";
import { isDrowningAlert } from "../utils/format";
import { logInfo } from "../utils/logger";

export default function LifeguardSessionEffects() {
  const { baseUrl, api, sessionToken, lifeguard, isAuthenticated, refreshLifeguard, logout, alertPreferences } = useApiContext();
  const notifiedSosIds = useRef(new Set());
  const sessionExpiryHandled = useRef(false);
  const navigation = useNavigation();

  const showSosNotification = useCallback((alert) => {
    const sosId = String(alert?.alert_id || alert?.event_id || "");
    if (!sosId || notifiedSosIds.current.has(sosId)) return;
    notifiedSosIds.current.add(sosId);
    const activeNumber = Number(lifeguard?.lifeguard_number);
    const activeLabel = Number.isInteger(activeNumber) && activeNumber > 0
      ? `Lifeguard ${activeNumber}`
      : lifeguard?.name || "lifeguard";
    const creatorLabel = alert?.created_by_number
      ? `Lifeguard ${alert.created_by_number}`
      : alert?.created_by_name || "a lifeguard";
    const voiceMessage = `${activeLabel}, emergency SOS alert in Zone ${alert?.zone || "the incident zone"}, activated by ${creatorLabel}. Respond immediately.`;
    if (alertPreferences.voiceAnnouncements) {
      Speech.stop();
      Speech.speak(voiceMessage, {
        language: "en-US",
        rate: 0.9,
        pitch: 0.9,
        volume: 1,
      });
    } else if (alertPreferences.alertSound) {
      Speech.stop();
      Speech.speak("Emergency SOS alert.", {
        language: "en-US",
        rate: 1,
        pitch: 1,
        volume: 1,
      });
    }
    Alert.alert(
      "🚨 EMERGENCY SOS",
      `${activeLabel}: ${creatorLabel} activated an emergency SOS in Zone ${alert.zone}. Respond immediately.`,
      [{ text: "Open Alert", onPress: () => navigation.navigate("Logs") }]
    );
  }, [alertPreferences.alertSound, alertPreferences.voiceAnnouncements, lifeguard?.lifeguard_number, lifeguard?.name, navigation]);

  useEffect(() => {
    if (!isAuthenticated || !lifeguard?.id) return undefined;
    let active = true;
    api.lifeguardAlerts(lifeguard.id, 100)
      .then((data) => {
        if (!active) return;
        const cutoff = Date.now() - 5 * 60 * 1000;
        const sos = (data?.alerts || []).find((alert) => {
          if (String(alert?.category || "").toLowerCase() !== "emergency_sos") return false;
          const rawTimestamp = alert?.timestamp || alert?.ts_utc || alert?.ts;
          const timestamp = typeof rawTimestamp === "number"
            ? rawTimestamp * 1000
            : Date.parse(String(rawTimestamp || ""));
          return Number.isFinite(timestamp) && timestamp >= cutoff;
        });
        if (sos) showSosNotification(sos);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [api, isAuthenticated, lifeguard?.id, showSosNotification]);

  useLifeguardHeartbeat(api, lifeguard?.id, isAuthenticated);
  useRefreshOnForeground(refreshLifeguard, isAuthenticated);

  const handleStreamEvent = useCallback(
    async (payload) => {
      if (!payload) return;

      if (payload.type === "session_expired") {
        if (sessionExpiryHandled.current) return;
        sessionExpiryHandled.current = true;
        Alert.alert("Session expired", "Please sign in again to continue receiving lifeguard alerts.", [
          { text: "Sign in again", onPress: () => logout() },
        ]);
        return;
      }

      if (payload.type === "alert") {
        const alert = payload.alert || payload;
        if (String(alert?.category || "").toLowerCase() === "emergency_sos") {
          showSosNotification(alert);
          if (alertPreferences.vibration) {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
          }
          return;
        }
        if (!isDrowningAlert(alert)) return;
        logInfo("SSE drowning alert — vibration", { zone: alert?.zone });
        if (alertPreferences.vibration) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
        }
        return;
      }

      if (payload.type === "assignment") {
        logInfo("SSE assignment update received", { zones: payload.zones });
        try {
          await refreshLifeguard();
          Alert.alert(
            "Assignment updated",
            payload.message || "Your assigned zones have changed.",
            [{ text: "OK" }]
          );
        } catch {
          // If refresh fails, still allow the app to continue.
        }
      }
    },
    [alertPreferences.vibration, logout, refreshLifeguard, showSosNotification]
  );

  useLifeguardAlertStream(
    baseUrl,
    lifeguard?.id,
    sessionToken,
    handleStreamEvent,
    isAuthenticated
  );

  return null;
}
