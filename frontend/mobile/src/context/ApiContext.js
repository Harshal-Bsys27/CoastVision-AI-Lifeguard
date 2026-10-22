import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createApi, isValidApiUrl, normalizeBaseUrl } from "../shared/api";
import {
  STORAGE_API_URL_KEY,
  STORAGE_LIFEGUARD_KEY,
  STORAGE_SESSION_TOKEN_KEY,
  STORAGE_STREAM_QUALITY_KEY,
  STORAGE_ALERT_PREFERENCES_KEY,
} from "../shared/constants";
import { logInfo } from "../utils/logger";

const ApiContext = createContext(null);
const sessionProfileCache = new Map();
const DEFAULT_ALERT_PREFERENCES = {
  voiceAnnouncements: true,
  vibration: true,
  alertSound: true,
};

function isExpoMetroUrl(url) {
  try {
    const parsed = new URL(url);
    return parsed.pathname.startsWith("/_expo") || parsed.port === "8081";
  } catch {
    return false;
  }
}

export function ApiProvider({ children }) {
  const [baseUrl, setBaseUrl] = useState("");
  const [ready, setReady] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [connected, setConnected] = useState(false);
  const [health, setHealth] = useState(null);
  const [sessionToken, setSessionToken] = useState("");
  const [lifeguard, setLifeguard] = useState(null);
  const [streamQuality, setStreamQuality] = useState("10");
  const [alertPreferences, setAlertPreferences] = useState(DEFAULT_ALERT_PREFERENCES);
  const sessionTokenRef = useRef("");
  const storageQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    sessionTokenRef.current = sessionToken;
  }, [sessionToken]);

  const api = useMemo(
    () => createApi(baseUrl, () => sessionTokenRef.current),
    [baseUrl]
  );

  const assignedZones = useMemo(() => {
    const zones = lifeguard?.zones;
    return Array.isArray(zones) ? zones : [];
  }, [lifeguard]);

  const persistSession = useCallback(async (token, profile) => {
    storageQueueRef.current = storageQueueRef.current.catch(() => {}).then(() =>
      AsyncStorage.multiSet([
        [STORAGE_SESSION_TOKEN_KEY, token || ""],
        [STORAGE_LIFEGUARD_KEY, JSON.stringify(profile || {})],
      ])
    );
    return storageQueueRef.current;
  }, []);

  const clearSessionStorage = useCallback(async () => {
    storageQueueRef.current = storageQueueRef.current.catch(() => {}).then(() =>
      AsyncStorage.multiRemove([STORAGE_SESSION_TOKEN_KEY, STORAGE_LIFEGUARD_KEY])
    );
    return storageQueueRef.current;
  }, []);

  const saveStreamQuality = useCallback(async (value) => {
    setStreamQuality(String(value));
    try {
      await AsyncStorage.setItem(STORAGE_STREAM_QUALITY_KEY, String(value));
    } catch {
      // Ignore preference save failures, still keep UI responsive.
    }
  }, []);

  const updateAlertPreference = useCallback(async (key, value) => {
    const next = { ...alertPreferences, [key]: Boolean(value) };
    setAlertPreferences(next);
    try {
      await AsyncStorage.setItem(STORAGE_ALERT_PREFERENCES_KEY, JSON.stringify(next));
    } catch {
      // Keep the in-memory preference even if storage is temporarily unavailable.
    }
  }, [alertPreferences]);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        const [[, storedUrl], [, storedToken], [, storedLifeguard], [, storedStreamQuality], [, storedAlertPreferences]] = await AsyncStorage.multiGet([
          STORAGE_API_URL_KEY,
          STORAGE_SESSION_TOKEN_KEY,
          STORAGE_LIFEGUARD_KEY,
          STORAGE_STREAM_QUALITY_KEY,
          STORAGE_ALERT_PREFERENCES_KEY,
        ]);

        if (!mounted) return;

        if (storedUrl) {
          const url = normalizeBaseUrl(storedUrl);
          if (isExpoMetroUrl(url)) {
            await AsyncStorage.removeItem(STORAGE_API_URL_KEY);
            logInfo("Cleared Expo Metro URL; backend URL is required", url);
          } else {
            setBaseUrl(url);
            logInfo("Loaded saved server URL", url);
          }
        }

        if (storedToken) {
          setSessionToken(storedToken);
          sessionTokenRef.current = storedToken;
        }

        if (storedLifeguard) {
          try {
            setLifeguard(JSON.parse(storedLifeguard));
          } catch {
            setLifeguard(null);
          }
        }

        if (storedStreamQuality) {
          setStreamQuality(storedStreamQuality);
        }
        if (storedAlertPreferences) {
          try {
            setAlertPreferences({ ...DEFAULT_ALERT_PREFERENCES, ...JSON.parse(storedAlertPreferences) });
          } catch {
            setAlertPreferences(DEFAULT_ALERT_PREFERENCES);
          }
        }

        if (mounted) {
          setReady(true);
          setAuthReady(true);
        }

        if (storedToken && storedUrl) {
          const url = normalizeBaseUrl(storedUrl);
          const client = createApi(url, () => storedToken);
          try {
            const me = await client.lifeguardMe();
            if (mounted) {
              setLifeguard(me);
              setSessionToken(storedToken);
              logInfo("Restored lifeguard session", { name: me?.name, zones: me?.zones });
            }
          } catch (error) {
            if (mounted && [401, 403].includes(error?.status)) {
              setSessionToken("");
              setLifeguard(null);
              sessionTokenRef.current = "";
              await clearSessionStorage();
              logInfo("Stored session expired — sign in again");
            } else {
              logInfo("Using cached lifeguard profile while server reconnects");
            }
          }
        }
      } finally {
        if (mounted) {
          setReady(true);
          setAuthReady(true);
        }
      }
    }

    bootstrap();
    return () => {
      mounted = false;
    };
  }, [clearSessionStorage]);

  const saveBaseUrl = useCallback(async (url) => {
    const normalized = normalizeBaseUrl(url);
    if (!isValidApiUrl(normalized)) {
      throw new Error("Enter a valid URL starting with http:// or https://");
    }
    if (isExpoMetroUrl(normalized)) {
      throw new Error("Use the backend public URL, not the Expo URL on port 8081.");
    }
    await AsyncStorage.setItem(STORAGE_API_URL_KEY, normalized);
    setBaseUrl(normalized);
    logInfo("Saved server URL", normalized);
    return normalized;
  }, []);

  const testConnection = useCallback(async () => {
    if (!baseUrl) {
      throw new Error("Set a server URL first");
    }
    logInfo("Testing connection", baseUrl);
    const result = await api.health();
    setConnected(true);
    setHealth(result);
    logInfo("Connection OK", { zones: result?.zones, device: result?.device });
    return result;
  }, [api, baseUrl]);

  const login = useCallback(
    async (phone, urlOverride) => {
      const phoneValue = String(phone || "").trim();
      if (!phoneValue) {
        throw new Error("Enter your phone number");
      }

      let activeUrl = baseUrl;
      if (urlOverride) {
        activeUrl = await saveBaseUrl(urlOverride);
      }
      if (!activeUrl) {
        throw new Error("Set the server URL first");
      }

      const client = createApi(activeUrl);
      const result = await client.lifeguardLogin(phoneValue);
      const token = result.session_token;
      if (!token) {
        throw new Error("Login failed — no session token returned");
      }

      // Store token and fetch full profile (including avatar URLs)
      sessionTokenRef.current = token;
      setSessionToken(token);
      const authClient = createApi(activeUrl, () => token);
      const profile = {
        ...result,
        id: result.id,
        zones: result.zones || [],
      };

      const normalizedProfile = {
        ...profile,
        avatar_url: profile?.avatar_url || profile?.avatar || profile?.avatarUrl || profile?.photo_url || profile?.photo,
        avatar: profile?.avatar || profile?.avatar_url || profile?.avatarUrl || profile?.photo_url || profile?.photo,
        avatar_thumb_url: profile?.avatar_thumb_url || profile?.avatar_thumb,
        avatar_thumb: profile?.avatar_thumb || profile?.avatar_thumb_url,
      };
      sessionProfileCache.set(String(normalizedProfile.id), normalizedProfile);
      setLifeguard(normalizedProfile);
      setConnected(true);
      persistSession(token, normalizedProfile).catch(() => {});
      logInfo("Lifeguard signed in", { name: normalizedProfile.name, zones: normalizedProfile.zones });

      authClient.lifeguardMe()
        .then(async (me) => {
          if (!me || sessionTokenRef.current !== token) return;
          const refreshedProfile = {
            ...me,
            avatar_url: me.avatar_url || me.avatar || normalizedProfile.avatar_url,
            avatar: me.avatar || me.avatar_url || normalizedProfile.avatar,
          };
          setLifeguard(refreshedProfile);
          sessionProfileCache.set(String(refreshedProfile.id), refreshedProfile);
          if (sessionTokenRef.current === token) {
            persistSession(token, refreshedProfile).catch(() => {});
          }
        })
        .catch(() => {
          logInfo("Profile refresh deferred; using login profile");
        });

      return normalizedProfile;
    },
    [baseUrl, persistSession, saveBaseUrl]
  );

  const logout = useCallback(async () => {
    const token = sessionTokenRef.current;
    sessionTokenRef.current = "";
    setSessionToken("");
    setLifeguard(null);
    setConnected(false);
    clearSessionStorage().catch(() => {});
    if (token) {
      createApi(baseUrl, () => token).lifeguardLogout().catch(() => {});
    }
    logInfo("Lifeguard signed out");
  }, [baseUrl, clearSessionStorage]);

  const refreshLifeguard = useCallback(async () => {
    if (!sessionTokenRef.current) return null;
    const me = await api.lifeguardMe();
    const profile = {
      ...me,
      avatar_url: me?.avatar_url || me?.avatar || me?.avatarUrl || me?.photo_url || me?.photo,
      avatar: me?.avatar || me?.avatar_url || me?.avatarUrl || me?.photo_url || me?.photo,
      avatar_thumb_url: me?.avatar_thumb_url || me?.avatar_thumb,
      avatar_thumb: me?.avatar_thumb || me?.avatar_thumb_url,
    };
    setLifeguard(profile);
    await persistSession(sessionTokenRef.current, profile);
    return profile;
  }, [api, persistSession]);

  const clearConnection = useCallback(() => {
    setConnected(false);
    setHealth(null);
  }, []);

  const value = useMemo(
    () => ({
      baseUrl,
      api,
      ready,
      authReady,
      connected,
      health,
      sessionToken,
      lifeguard,
      assignedZones,
      streamQuality,
      saveStreamQuality,
      alertPreferences,
      updateAlertPreference,
      isAuthenticated: Boolean(sessionToken && lifeguard),
      saveBaseUrl,
      testConnection,
      login,
      logout,
      refreshLifeguard,
      clearConnection,
      setConnected,
      setHealth,
    }),
    [
      baseUrl,
      api,
      ready,
      authReady,
      connected,
      health,
      sessionToken,
      lifeguard,
      assignedZones,
      streamQuality,
      saveStreamQuality,
      alertPreferences,
      updateAlertPreference,
      saveBaseUrl,
      testConnection,
      login,
      logout,
      refreshLifeguard,
      clearConnection,
    ]
  );

  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

export function useApiContext() {
  const context = useContext(ApiContext);
  if (!context) {
    throw new Error("useApiContext must be used within ApiProvider");
  }
  return context;
}
