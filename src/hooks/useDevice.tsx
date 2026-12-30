"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";

export type DeviceProfile = "mobile-portrait" | "mobile-landscape" | "tablet" | "desktop";
export type ViewModePreference = "auto" | "mobile" | "desktop";

export interface DeviceInfo {
  /** Thiết bị đang hiển thị theo chế độ di động (có tính đến tùy chọn ghi đè viewMode) */
  isMobile: boolean;
  /** Kết quả nhận diện tự động từ trình duyệt & kích thước màn hình */
  detectedMobile: boolean;
  isTablet: boolean;
  isTouch: boolean;
  isLandscape: boolean;
  /** Khớp đặc trưng Samsung Galaxy S10+ (412×869 portrait / 869×412 landscape hoặc UA SM-G975/SamsungBrowser) */
  isSamsungS10Plus: boolean;
  os: "android" | "ios" | "other";
  profile: DeviceProfile;
  viewportWidth: number;
  viewportHeight: number;
  isReady: boolean;
  /** Trạng thái mở menu ngăn kéo (drawer) trên di động */
  isMobileSidebarOpen: boolean;
  openMobileSidebar: () => void;
  closeMobileSidebar: () => void;
  toggleMobileSidebar: () => void;
  /** Chế độ hiển thị: Tự động / Di động / Máy tính */
  viewMode: ViewModePreference;
  setViewMode: (mode: ViewModePreference) => void;
}

const DEFAULT_CONTEXT: DeviceInfo = {
  isMobile: false,
  detectedMobile: false,
  isTablet: false,
  isTouch: false,
  isLandscape: false,
  isSamsungS10Plus: false,
  os: "other",
  profile: "desktop",
  viewportWidth: 1280,
  viewportHeight: 800,
  isReady: false,
  isMobileSidebarOpen: false,
  openMobileSidebar: () => {},
  closeMobileSidebar: () => {},
  toggleMobileSidebar: () => {},
  viewMode: "auto",
  setViewMode: () => {},
};

const DeviceContext = createContext<DeviceInfo>(DEFAULT_CONTEXT);

const VIEW_MODE_STORAGE_KEY = "tms-view-mode";

const MOBILE_UA_REGEX =
  /Android.*Mobile|webOS|iPhone|iPod|BlackBerry|IEMobile|Opera Mini|SM-G975|SM-G973|SM-G970|Mobile/i;
const TABLET_UA_REGEX = /iPad|Android(?!.*Mobile)|Tablet/i;
const S10_PLUS_UA_REGEX = /SM-G975|SamsungBrowser/i;

function detectSnapshot() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ua = navigator.userAgent || "";
  const isTouch =
    window.matchMedia("(pointer: coarse)").matches ||
    (navigator.maxTouchPoints ?? 0) > 0;

  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const os: "android" | "ios" | "other" = isAndroid
    ? "android"
    : isIOS
      ? "ios"
      : "other";

  const isLandscape = width > height;
  const shortSide = Math.min(width, height);
  const longSide = Math.max(width, height);

  const uaMobile = MOBILE_UA_REGEX.test(ua);
  const uaTablet = !uaMobile && TABLET_UA_REGEX.test(ua);

  // Samsung Galaxy S10+ reference: 412×869 CSS px (portrait) or 869×412 (landscape)
  const isS10Viewport =
    shortSide >= 360 && shortSide <= 430 && longSide >= 740 && longSide <= 940;
  const isSamsungS10Plus =
    S10_PLUS_UA_REGEX.test(ua) && shortSide <= 520
      ? true
      : isS10Viewport && (isTouch || uaMobile);

  // Phone detection:
  // 1) Portrait width < 768px (covers S10+ 412px and all phones)
  // 2) Landscape phone: short side <= 500px AND (touch device or mobile UA), covers S10+ 869×412
  const detectedMobile =
    width < 768 || (isLandscape && shortSide <= 500 && (isTouch || uaMobile));

  const isTablet =
    !detectedMobile && (uaTablet || (width >= 768 && width < 1024));

  return {
    detectedMobile,
    isTablet,
    isTouch,
    isLandscape,
    isSamsungS10Plus,
    os,
    viewportWidth: width,
    viewportHeight: height,
  };
}

export function DeviceProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState({
    detectedMobile: false,
    isTablet: false,
    isTouch: false,
    isLandscape: false,
    isSamsungS10Plus: false,
    os: "other" as "android" | "ios" | "other",
    viewportWidth: 1280,
    viewportHeight: 800,
    isReady: false,
  });
  const [viewMode, setViewModeState] = useState<ViewModePreference>("auto");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  useEffect(() => {
    const update = () => {
      const next = detectSnapshot();
      setSnapshot({ ...next, isReady: true });
      if (!next.detectedMobile) {
        setIsMobileSidebarOpen(false);
      }
    };

    const rafId = window.requestAnimationFrame(() => {
      const savedMode = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
      if (savedMode === "auto" || savedMode === "mobile" || savedMode === "desktop") {
        setViewModeState(savedMode);
      }
      update();
    });

    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  const setViewMode = useCallback((mode: ViewModePreference) => {
    setViewModeState(mode);
    localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    if (mode === "desktop") {
      setIsMobileSidebarOpen(false);
    }
  }, []);

  const isMobile =
    viewMode === "mobile"
      ? true
      : viewMode === "desktop"
        ? false
        : snapshot.detectedMobile;

  const profile: DeviceProfile = isMobile
    ? snapshot.isLandscape
      ? "mobile-landscape"
      : "mobile-portrait"
    : snapshot.isTablet
      ? "tablet"
      : "desktop";

  // Reflect detected device state on <html> for pure CSS optimizations
  useEffect(() => {
    if (!snapshot.isReady) return;
    const root = document.documentElement;
    root.dataset.device = isMobile ? "mobile" : snapshot.isTablet ? "tablet" : "desktop";
    root.dataset.mobile = isMobile ? "true" : "false";
    root.dataset.orientation = snapshot.isLandscape ? "landscape" : "portrait";
    root.dataset.touch = snapshot.isTouch ? "true" : "false";
    root.dataset.s10Profile = snapshot.isSamsungS10Plus ? "true" : "false";
    root.dataset.os = snapshot.os;
  }, [isMobile, snapshot]);

  const openMobileSidebar = useCallback(() => setIsMobileSidebarOpen(true), []);
  const closeMobileSidebar = useCallback(() => setIsMobileSidebarOpen(false), []);
  const toggleMobileSidebar = useCallback(
    () => setIsMobileSidebarOpen((prev) => !prev),
    []
  );

  const value = useMemo<DeviceInfo>(
    () => ({
      isMobile,
      detectedMobile: snapshot.detectedMobile,
      isTablet: snapshot.isTablet,
      isTouch: snapshot.isTouch,
      isLandscape: snapshot.isLandscape,
      isSamsungS10Plus: snapshot.isSamsungS10Plus,
      os: snapshot.os,
      profile,
      viewportWidth: snapshot.viewportWidth,
      viewportHeight: snapshot.viewportHeight,
      isReady: snapshot.isReady,
      isMobileSidebarOpen,
      openMobileSidebar,
      closeMobileSidebar,
      toggleMobileSidebar,
      viewMode,
      setViewMode,
    }),
    [
      isMobile,
      snapshot,
      profile,
      isMobileSidebarOpen,
      openMobileSidebar,
      closeMobileSidebar,
      toggleMobileSidebar,
      viewMode,
      setViewMode,
    ]
  );

  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}

export function useDevice(): DeviceInfo {
  return useContext(DeviceContext);
}
