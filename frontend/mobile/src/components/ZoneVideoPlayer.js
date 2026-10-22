import React, { useEffect, useState, useRef } from "react";
import { Image, StyleSheet, View, useWindowDimensions } from "react-native";
import { Text, ActivityIndicator, Button } from "react-native-paper";
import { colors } from "../theme";

/**
 * Flicker-free zone video player for detail view.
 * Never blanks screen - keeps showing previous frame while loading new one.
 * Ultra-smooth streaming experience.
 */
export default function ZoneVideoPlayer({ 
  frameUrl, 
  streamUrl,
  height,
  aspectRatio = 16 / 9,
  fps = 5,
}) {
  const { width } = useWindowDimensions();
  const [displayUrl, setDisplayUrl] = useState(null);
  const [failed, setFailed] = useState(false);
  const [stale, setStale] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [retryNonce, setRetryNonce] = useState(0);
  const pollingIntervalRef = useRef(null);
  const frameCountRef = useRef(0);
  const requestIdRef = useRef(0);
  const urlRef = useRef(frameUrl || streamUrl);
  const displayUrlRef = useRef(null);
  const initialTimeoutRef = useRef(null);
  const hasLoadedFrameRef = useRef(false);
  const effectiveFps = Math.min(20, Math.max(3, Number(fps) || 10));

  // Calculate responsive dimensions
  const containerWidth = width - 32; // padding
  let calculatedHeight = height;
  if (!calculatedHeight) {
    calculatedHeight = Math.round(containerWidth / aspectRatio);
  }

  // Update URL reference
  useEffect(() => {
    urlRef.current = frameUrl || streamUrl;
  }, [frameUrl, streamUrl]);

  useEffect(() => {
    const activeUrl = frameUrl || streamUrl;
    if (!activeUrl) {
      setFailed(false);
      setStale(false);
      setIsInitialLoading(false);
      return undefined;
    }

    let active = true;
    setFailed(false);
    setIsInitialLoading(true);
    frameCountRef.current = 0;
    hasLoadedFrameRef.current = false;
    requestIdRef.current += 1;
    const firstFrameUrl = `${activeUrl}${activeUrl.includes("?") ? "&" : "?"}_f=0`;
    setDisplayUrl(firstFrameUrl);
    displayUrlRef.current = firstFrameUrl;

    initialTimeoutRef.current = setTimeout(() => {
      if (!active) return;
      setIsInitialLoading(false);
      setFailed(true);
    }, 10000);

    const startPolling = setTimeout(() => {
      pollingIntervalRef.current = setInterval(() => {
        frameCountRef.current += 1;
        const newFrameUrl = `${urlRef.current}${urlRef.current.includes("?") ? "&" : "?"}_f=${frameCountRef.current}`;
        const requestId = ++requestIdRef.current;

        Image.prefetch(newFrameUrl)
          .then(() => {
            if (!active || requestId !== requestIdRef.current) return;
            setDisplayUrl(newFrameUrl);
            displayUrlRef.current = newFrameUrl;
            setStale(false);
          })
          .catch(() => setStale(true));
      }, Math.max(80, 1000 / effectiveFps));
    }, 120);

    return () => {
      active = false;
      clearTimeout(startPolling);
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      if (initialTimeoutRef.current) {
        clearTimeout(initialTimeoutRef.current);
      }
    };
  }, [frameUrl, streamUrl, effectiveFps, retryNonce]);

  if (!frameUrl && !streamUrl) {
    return (
      <View style={[styles.container, { height: calculatedHeight }]}>
        <Text style={styles.fallback}>No stream URL configured</Text>
      </View>
    );
  }

  if (failed && !hasLoadedFrameRef.current) {
    return (
      <View style={[styles.container, { height: calculatedHeight }]}>
        <Text style={styles.fallback}>Video stream unavailable</Text>
        <Button
          mode="contained-tonal"
          compact
          onPress={() => {
            setFailed(false);
            setIsInitialLoading(true);
            setRetryNonce((value) => value + 1);
          }}
          style={styles.retryButton}
        >
          Retry
        </Button>
      </View>
    );
  }

  return (
    <View style={[styles.container, { height: calculatedHeight }]}>
      {displayUrl && (
        <Image
          source={{ uri: displayUrl }}
          style={styles.video}
          resizeMode="cover"
          onLoad={() => {
            if (initialTimeoutRef.current) {
              clearTimeout(initialTimeoutRef.current);
              initialTimeoutRef.current = null;
            }
            hasLoadedFrameRef.current = true;
            setIsInitialLoading(false);
            setFailed(false);
          }}
          onError={() => {
            setIsInitialLoading(false);
            setFailed(true);
          }}
        />
      )}
      {stale && <Text style={styles.status}>Reconnecting...</Text>}
      {isInitialLoading && (
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loaderText}>Loading stream...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: "100%",
    backgroundColor: colors.surfaceAlt,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  video: {
    width: "100%",
    height: "100%",
  },
  loader: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.4)",
    zIndex: 1,
  },
  loaderText: {
    color: colors.primary,
    marginTop: 12,
    fontSize: 12,
    fontWeight: "600",
  },
  status: {
    position: "absolute",
    top: 10,
    right: 10,
    color: "#fff",
    backgroundColor: "rgba(127,29,29,0.85)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 11,
    fontWeight: "800",
  },
  fallback: {
    color: colors.textMuted,
    textAlign: "center",
    fontWeight: "600",
    fontSize: 14,
  },
  retryButton: {
    marginTop: 10,
  },
});
