import React from "react";

export type CameraStatus = "Online" | "Warning" | "Offline";
export type StreamType = "RTSP" | "ONVIF" | "SRT" | "WebRTC" | "HLS";
export type SetupTypeLabel = "Building Gateway" | "Wi-Fi Hotspot" | "Vehicle PoE Kit" | "Wi-Fi Dongle" | "Custom / Any Manufacturer";
export type PlayerMode = "native-hls" | "webrtc" | "rtsp-bridge";

export interface CameraItem {
  id: string;
  name: string;
  site: string;
  zone: string;
  status: CameraStatus;
  vendor: string;
  model: string;
  stream: StreamType;
  streamUrl: string;
  lastSeen: string;
  health: number;
  tags: string[];
  setupType: SetupTypeLabel;
  exposureMode: string;
  retention: string;
  indexing: string;
  protocolPath: PlayerMode;
  gatewayId: string;
  locationType: "Building" | "Vehicle";
}

export interface SetupOption {
  id: string;
  label: string;
  setupLabel: SetupTypeLabel;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  exposure: string;
}

export interface EventItem {
  id: string;
  time: string;
  camera: string;
  type: string;
  summary: string;
  confidence: string;
  queryMatch: boolean;
}

export interface PlayerState {
  status: "idle" | "connecting" | "ready" | "error";
  message: string;
}