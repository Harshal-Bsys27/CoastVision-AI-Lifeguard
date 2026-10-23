import { useCallback, useEffect, useRef, useState } from "react";
import { AppState } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useIsFocused } from "@react-navigation/native";
import { logPollFailure } from "../utils/logger";

const responseCache = new Map();

function persistCache(cacheKey, data) {
  if (!cacheKey) return;
  const cached = { data, timestamp: Date.now() };
  responseCache.set(cacheKey, cached);
  AsyncStorage.setItem(`coastvision_api_cache:${cacheKey}`, JSON.stringify(cached)).catch(() => {});
}

const FRIENDLY_MESSAGES = {
  "crowd-alerts": "Unable to fetch crowd alerts. Retrying...",
  "crowd-status": "Unable to fetch crowd status. Retrying...",
  "response-times": "Unable to fetch response times. Retrying...",
  alerts: "Unable to fetch alerts. Retrying...",
  zones: "Unable to fetch zones. Retrying...",
  health: "Unable to reach server. Retrying...",
};

function toFriendlyError(debugName, err) {
  const friendly = FRIENDLY_MESSAGES[debugName] || "Unable to fetch data. Retrying...";
  const wrapped = new Error(friendly);
  wrapped.originalError = err;
  wrapped.isPollError = true;
  return wrapped;
}

export function usePollApi(
  fetcher,
  intervalMs,
  enabled = true,
  initialData = null,
  debugName = "api",
  {
    keepPreviousDataOnError = true,
    cacheKey = "",
    cacheTtlMs = 30000,
    allowStaleCache = false,
  } = {}
) {
  const isFocused = useIsFocused();
  const cached = cacheKey ? responseCache.get(cacheKey) : null;
  const hasFreshCache = cached && Date.now() - cached.timestamp < cacheTtlMs;
  const hasUsableCache = cached && (hasFreshCache || allowStaleCache);
  const [data, setData] = useState(hasUsableCache ? cached.data : initialData);
  const [loading, setLoading] = useState(Boolean(enabled) && !hasUsableCache);
  const [error, setError] = useState(null);
  const fetcherRef = useRef(fetcher);
  const initialDataRef = useRef(initialData);
  fetcherRef.current = fetcher;
  initialDataRef.current = initialData;

  const refresh = useCallback(async () => {
    try {
      const result = await fetcherRef.current();
      setData(result);
      persistCache(cacheKey, result);
      setError(null);
      return result;
    } catch (err) {
      logPollFailure(debugName, err);
      const friendly = toFriendlyError(debugName, err);
      setError(friendly);
      if (!keepPreviousDataOnError) {
        setData(initialData);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [cacheKey, debugName, initialData, keepPreviousDataOnError]);

  useEffect(() => {
    const nextCached = cacheKey ? responseCache.get(cacheKey) : null;
    const nextHasFreshCache = nextCached && Date.now() - nextCached.timestamp < cacheTtlMs;
    const nextHasUsableCache = nextCached && (nextHasFreshCache || allowStaleCache);
    setData(nextHasUsableCache ? nextCached.data : initialDataRef.current);
    setLoading(Boolean(enabled) && !nextHasUsableCache);
    setError(null);
  }, [allowStaleCache, cacheKey, cacheTtlMs, enabled]);

  useEffect(() => {
    if (!cacheKey || responseCache.has(cacheKey)) return undefined;
    let active = true;
    AsyncStorage.getItem(`coastvision_api_cache:${cacheKey}`)
      .then((stored) => {
        if (!active || !stored) return;
        const cachedResponse = JSON.parse(stored);
        if (Date.now() - cachedResponse.timestamp < cacheTtlMs || allowStaleCache) {
          responseCache.set(cacheKey, cachedResponse);
          setData(cachedResponse.data);
          setLoading(false);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [allowStaleCache, cacheKey, cacheTtlMs]);

  useEffect(() => {
    if (!enabled || !isFocused) return undefined;

    let active = true;
    let timer = null;
    const appState = { current: AppState.currentState };

    const run = async () => {
      if (!active || appState.current !== "active" || !isFocused) return;
      try {
        const result = await fetcherRef.current();
        if (active) {
          setData(result);
          persistCache(cacheKey, result);
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          logPollFailure(debugName, err);
          setError(toFriendlyError(debugName, err));
          setLoading(false);
        }
      }
    };

    run();
    timer = setInterval(run, intervalMs);

    const sub = AppState.addEventListener("change", (nextState) => {
      appState.current = nextState;
      if (nextState === "active" && isFocused) {
        run();
      }
    });

    return () => {
      active = false;
      if (timer) clearInterval(timer);
      sub.remove();
    };
  }, [cacheKey, debugName, enabled, intervalMs, isFocused]);

  return { data, loading, error, refresh };
}
