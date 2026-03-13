import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity,
  /*AlertCircle,*/
  AlertTriangle,
  ArrowRight,
  Camera,
  Car,
  CheckCircle2,
  Clock3,
  Cloud,
  Database,
  Eye,
  Filter,
  HardDrive,
  Loader2,
  Moon,
  Network,
  PlayCircle,
  Plus,
  Radio,
  Router, 
  Search,
  Server,
  Settings2,
  Smartphone,
  Sparkles,
  Sun,
  Video,
  Wifi,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
/*import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";*/
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
/*import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";*/
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { BackendService } from "./cameraBackend";

type CameraStatus = "Online" | "Warning" | "Offline";
type StreamType = "RTSP" | "ONVIF" | "SRT" | "WebRTC" | "HLS";
type SetupTypeLabel = "Building Gateway" | "Wi-Fi Hotspot" | "Vehicle PoE Kit" | "Wi-Fi Dongle" | "Custom / Any Manufacturer";
type PlayerMode = "native-hls" | "webrtc" | "rtsp-bridge";

type CameraItem = {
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
  codec?: string;
  resolution?: string;
};

type SetupOption = {
  id: string;
  label: string;
  setupLabel: SetupTypeLabel;
  icon: React.ComponentType<{ className?: string }>;
  summary: string;
  exposure: string;
};

/*type EventItem = {
  id: string;
  time: string;
  camera: string;
  type: string;
  summary: string;
  confidence: string;
  queryMatch: boolean;
};*/

type NewCameraForm = {
  setupType: string;
  name: string;
  site: string;
  vendor: string;
  cameraModel: string;
  stream: StreamType;
  lprMode: string;
  connectivitySource: string;
  hotspotName: string;
  gatewayId: string;
  localIp: string;
  port: string;
  onvifPort: string;
  username: string;
  password: string;
  streamPath: string;
  retention: string;
  indexingProfile: string;
  recordingMode: string;
  playerMode: PlayerMode;
  publicPlaybackUrl: string;
};

type PlayerState = {
  status: "idle" | "connecting" | "ready" | "error";
  message: string;
};

const setupOptions: SetupOption[] = [
  {
    id: "option1",
    label: "Option 1 - Vehicle PoE Kit",
    setupLabel: "Vehicle PoE Kit",
    icon: Car,
    summary: "PMC8266-FPE camera + RUT241 Teltonika router + 12V PoE injector",
    exposure: "Gateway or relay agent establishes outbound secure connectivity from the vehicle to Azure.",
  },
  {
    id: "option2",
    label: "Option 2 - Wi-Fi Camera + Phone Hotspot",
    setupLabel: "Wi-Fi Hotspot",
    icon: Smartphone,
    summary: "Wi-Fi camera uses mobile hotspot for internet backhaul.",
    exposure: "Platform consumes a browser-safe playback URL or a relay-generated feed from the hotspot path.",
  },
  {
    id: "option3",
    label: "Option 3 - Wi-Fi Camera + USB Wi-Fi Dongle",
    setupLabel: "Wi-Fi Dongle",
    icon: Wifi,
    summary: "Wi-Fi camera with dongle-based internet connectivity or attached edge device.",
    exposure: "The edge relay converts local stream access into secure platform delivery.",
  },
  {
    id: "custom",
    label: "Custom / Any Manufacturer",
    setupLabel: "Custom / Any Manufacturer",
    icon: Camera,
    summary: "Generic onboarding for RTSP, ONVIF, SRT, HLS, WebRTC or vendor adapters.",
    exposure: "Platform chooses direct playback, WebRTC session, or RTSP-to-HLS/WebRTC bridge.",
  },
];

const initialCameras: CameraItem[] = [
  {
    id: "CAM-001",
    name: "Sydney CBD - Entry Lane 1",
    site: "Town Hall",
    zone: "Zone A",
    status: "Online",
    vendor: "Axis",
    model: "P3265-LVE",
    stream: "HLS",
    streamUrl: "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8",
    lastSeen: "2 sec ago",
    health: 97,
    tags: ["LPR", "Outdoor", "Entry"],
    setupType: "Building Gateway",
    exposureMode: "Gateway Tunnel",
    retention: "30 days",
    indexing: "Vehicle + Motion + Plate",
    protocolPath: "native-hls",
    gatewayId: "GW-TOWNHALL-01",
    locationType: "Building",
    codec: "H.264",
    resolution: "1920x1080",
  },
  {
    id: "CAM-002",
    name: "Sydney CBD - Payment Kiosk",
    site: "Town Hall",
    zone: "Kiosk Bay",
    status: "Online",
    vendor: "Hikvision",
    model: "DS-2CD2146G2",
    stream: "WebRTC",
    streamUrl: "wss://signal.openvision.local/session/CAM-002",
    lastSeen: "4 sec ago",
    health: 93,
    tags: ["Lobby", "Indoor"],
    setupType: "Wi-Fi Hotspot",
    exposureMode: "Edge Relay",
    retention: "14 days",
    indexing: "Motion + Person",
    protocolPath: "webrtc",
    gatewayId: "HOTSPOT-TOWNHALL-01",
    locationType: "Building",
    codec: "H.265",
    resolution: "2560x1440",
  },
  {
    id: "CAM-003",
    name: "Darling Harbour - Exit Bay",
    site: "Harbourside",
    zone: "Exit",
    status: "Warning",
    vendor: "Milesight",
    model: "LPR Bullet",
    stream: "RTSP",
    streamUrl: "rtsp://edge-relay.local/harbourside/CAM-003",
    lastSeen: "37 sec ago",
    health: 68,
    tags: ["LPR", "Exit"],
    setupType: "Vehicle PoE Kit",
    exposureMode: "Gateway Tunnel",
    retention: "30 days",
    indexing: "Vehicle + Plate + Zone",
    protocolPath: "rtsp-bridge",
    gatewayId: "RUT241-VEH-12",
    locationType: "Vehicle",
    codec: "H.264",
    resolution: "1280x720",
  },
  {
    id: "CAM-004",
    name: "North Car Park - Roof",
    site: "University Precinct",
    zone: "Roof Level",
    status: "Offline",
    vendor: "Hanwha",
    model: "QNO-7080R",
    stream: "SRT",
    streamUrl: "srt://edge-relay.local/university/CAM-004",
    lastSeen: "18 min ago",
    health: 21,
    tags: ["Overview", "Outdoor"],
    setupType: "Wi-Fi Dongle",
    exposureMode: "Direct Pull",
    retention: "7 days",
    indexing: "Motion Only",
    protocolPath: "rtsp-bridge",
    gatewayId: "DONGLE-UNI-04",
    locationType: "Building",
    codec: "H.264",
    resolution: "1920x1080",
  },
];

/*const mockEvents: EventItem[] = [
  { id: "EV-1042", time: "11 Mar 2026, 09:42", camera: "Sydney CBD - Entry Lane 1", type: "Vehicle detected", summary: "White Toyota entered zone A", confidence: "98%", queryMatch: true },
  { id: "EV-1041", time: "11 Mar 2026, 09:40", camera: "Darling Harbour - Exit Bay", type: "Number plate read", summary: "Plate CJP-482 recognised", confidence: "96%", queryMatch: true },
  { id: "EV-1038", time: "11 Mar 2026, 09:33", camera: "Sydney CBD - Payment Kiosk", type: "Person lingered", summary: "Person remained near kiosk for 3m 12s", confidence: "89%", queryMatch: false },
  { id: "EV-1033", time: "11 Mar 2026, 09:18", camera: "North Car Park - Roof", type: "Camera health alert", summary: "Bitrate dropped below threshold", confidence: "100%", queryMatch: false },
];*/

const queryExamples = [
  "show red vehicles near exit between 8am and 9am",
  "find plate CJP-482 yesterday",
  "show people near payment machines after 10pm",
  "vehicles stopped in loading zone longer than 5 minutes",
];

/*const productionReadinessChecks = [
  "Real player-ready frontend supports HLS, WebRTC signalling path, and RTSP bridge metadata.",
  "Camera registry and onboarding form remain stable after add/reset operations.",
  "Filter empty state renders without crashing.",
  "Live player shell handles connecting, ready, and fallback states.",
  "Azure-oriented architecture panels render with no syntax errors and no truncated JSX.",
  "Selected camera details always stay aligned with the player state and ingestion mode.",
];*/

const defaultNewCamera: NewCameraForm = {
  setupType: "option1",
  name: "",
  site: "",
  vendor: "Generic",
  cameraModel: "",
  stream: "HLS",
  lprMode: "none",
  connectivitySource: "router",
  hotspotName: "",
  gatewayId: "",
  localIp: "",
  port: "554",
  onvifPort: "80",
  username: "",
  password: "",
  streamPath: "/stream1",
  retention: "30 days",
  indexingProfile: "vehicle_plate_motion",
  recordingMode: "Continuous",
  playerMode: "native-hls",
  publicPlaybackUrl: "",
};

function getSetupMeta(setupId: string): SetupOption {
  return setupOptions.find((item) => item.id === setupId) ?? setupOptions[setupOptions.length - 1];
}

function getExposureMode(setupType: string): string {
  if (setupType === "custom") return "Adaptive Ingestion";
  if (setupType === "option3") return "Edge Relay";
  if (setupType === "option2") return "Hotspot Relay";
  return "Gateway Tunnel";
}

function getIndexingLabel(profile: string): string {
  if (profile === "vehicle_plate_motion") return "Vehicle + Plate + Motion";
  if (profile === "motion_person") return "Motion + Person";
  return "Custom Indexing";
}

function getConnectivityLabel(source: string): string {
  if (source === "hotspot") return "Phone hotspot backhaul";
  if (source === "dongle") return "USB dongle backhaul";
  if (source === "direct") return "Direct internet backhaul";
  return "Router / gateway backhaul";
}

function getPlayerModeLabel(mode: PlayerMode): string {
  if (mode === "native-hls") return "Native HLS Playback";
  if (mode === "webrtc") return "WebRTC Session";
  return "RTSP Bridge via HLS/WebRTC";
}

function getSuggestedProtocol(stream: StreamType): PlayerMode {
  if (stream === "HLS") return "native-hls";
  if (stream === "WebRTC") return "webrtc";
  return "rtsp-bridge";
}

/*function buildPlaybackUrl(form: NewCameraForm): string {
  if (form.publicPlaybackUrl.trim()) return form.publicPlaybackUrl.trim();
  if (form.playerMode === "native-hls") return "https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8";
  if (form.playerMode === "webrtc") return `wss://signal.openvision.local/session/${form.gatewayId || "new-camera"}`;
  return `rtsp://${form.localIp || "camera.local"}:${form.port || "554"}${form.streamPath || "/stream1"}`;
}*/

function StatCard({ title, value, subtitle, icon: Icon }: { title: string; value: string | number; subtitle: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <Card className="rounded-2xl shadow-sm bg-white dark:bg-slate-900 dark:border-slate-800 transition-colors">
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-sm text-slate-500 dark:text-slate-400">{title}</p>
            <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-white">{value}</p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
          <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 p-3 transition-colors">
            <Icon className="h-5 w-5 text-slate-700 dark:text-emerald-400" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: CameraStatus }) {
  const classes: Record<CameraStatus, string> = {
    Online: "bg-emerald-100 text-emerald-700 border-emerald-200",
    Warning: "bg-amber-100 text-amber-700 border-amber-200",
    Offline: "bg-rose-100 text-rose-700 border-rose-200",
  };

  return (
    <Badge variant="outline" className={classes[status]}>
      {status}
    </Badge>
  );
}

/*function FlowStep({ title, body, icon: Icon }: { title: string; body: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="rounded-2xl border bg-white p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <div className="rounded-xl bg-slate-100 p-2">
          <Icon className="h-4 w-4 text-slate-700" />
        </div>
        {title}
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-600">{body}</p>
    </div>
  );
}*/

function LivePlayerShell({ camera }: { camera: CameraItem }) {
  const [playerState, setPlayerState] = useState<PlayerState>({ status: "idle", message: "Ready to initialise player" });

  useEffect(() => {
    setPlayerState({ status: "connecting", message: `Connecting via ${getPlayerModeLabel(camera.protocolPath)}` });
    const timer = setTimeout(() => {
      if (camera.status === "Offline") {
        setPlayerState({ status: "error", message: "Camera offline. Waiting for gateway or stream recovery." });
      } else {
        setPlayerState({ status: "ready", message: camera.protocolPath === "native-hls" ? "HLS stream attached and ready for playback" : camera.protocolPath === "webrtc" ? "WebRTC session negotiated via signalling service" : "RTSP bridge prepared for playback delivery" });
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [camera]);

  const isNativeHls = camera.protocolPath === "native-hls" && camera.streamUrl.endsWith(".m3u8");

  return (
    <div className="relative aspect-video overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-700 text-white">
      <div className="absolute left-4 top-4 z-20 flex items-center gap-2">
        <Badge className="bg-rose-500 text-white hover:bg-rose-500">LIVE</Badge>
        <Badge variant="outline" className="border-white/20 bg-white/10 text-white">{camera.stream}</Badge>
        <Badge variant="outline" className="border-white/20 bg-white/10 text-white">{getPlayerModeLabel(camera.protocolPath)}</Badge>
      </div>

      {isNativeHls ? (
        <video
          key={camera.id}
          className="absolute inset-0 h-full w-full object-cover"
          src={camera.streamUrl}
          controls
          autoPlay
          muted
          playsInline
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="mx-auto max-w-xl px-8 text-center">
            <Video className="mx-auto mb-4 h-12 w-12 text-white/80" />
            <p className="text-xl font-semibold">Player integration shell</p>
            <p className="mt-2 text-sm leading-6 text-white/70">
              This production-grade frontend is ready for Azure-hosted HLS manifests, WebRTC signalling, or RTSP bridge endpoints.
            </p>
            <div className="mt-4 rounded-2xl border border-white/10 bg-black/20 p-4 text-left text-sm text-white/80">
              <div className="font-semibold">Current stream endpoint</div>
              <div className="mt-2 break-all font-mono text-xs text-white/70">{camera.streamUrl}</div>
            </div>
          </div>
        </div>
      )}

      <div className="absolute bottom-4 left-4 right-4 z-20 flex items-center justify-between rounded-2xl bg-black/30 px-4 py-3 backdrop-blur">
        <div className="flex items-center gap-3 text-sm text-white/80">
          {playerState.status === "connecting" ? <Loader2 className="h-4 w-4 animate-spin" /> : playerState.status === "ready" ? <CheckCircle2 className="h-4 w-4" /> : playerState.status === "error" ? <AlertTriangle className="h-4 w-4" /> : <Clock3 className="h-4 w-4" />}
          <span>{playerState.message}</span>
        </div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="secondary" className="rounded-xl">Playback</Button>
          <Button size="sm" variant="secondary" className="rounded-xl">Clip</Button>
          <Button size="sm" variant="secondary" className="rounded-xl">Snapshot</Button>
        </div>
      </div>
    </div>
  );
}

export default function OpenVisionProductionPrototype() {
  const [cameras, setCameras] = useState<CameraItem[]>(initialCameras);
  const [selectedCameraId, setSelectedCameraId] = useState(initialCameras[0].id);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("find plate CJP-482 yesterday");
  const [vendor, setVendor] = useState("all");
  const [streamType, setStreamType] = useState("all");
  const [setupFilter, setSetupFilter] = useState("all");
  const [newCamera, setNewCamera] = useState<NewCameraForm>(defaultNewCamera);
  const [isRegistering, setIsRegistering] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  const selectedCamera = cameras.find((camera) => camera.id === selectedCameraId) ?? cameras[0];
  const selectedSetupOption = getSetupMeta(newCamera.setupType);

  const filteredCameras = useMemo(() => {
    return cameras.filter((camera) => {
      const haystack = [camera.id, camera.name, camera.site, camera.zone, camera.vendor, camera.setupType, ...camera.tags].join(" ").toLowerCase();
      const matchesSearch = haystack.includes(search.toLowerCase());
      const matchesVendor = vendor === "all" || camera.vendor === vendor;
      const matchesStream = streamType === "all" || camera.stream === streamType;
      const matchesSetup = setupFilter === "all" || camera.setupType === setupFilter;
      return matchesSearch && matchesVendor && matchesStream && matchesSetup;
    });
  }, [cameras, search, vendor, streamType, setupFilter]);

  const onlineCount = cameras.filter((camera) => camera.status === "Online").length;
  const warningCount = cameras.filter((camera) => camera.status === "Warning").length;
  const offlineCount = cameras.filter((camera) => camera.status === "Offline").length;

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDarkMode]);

  function runQuery() {
    const lower = query.toLowerCase();
    if (lower.includes("plate") || lower.includes("vehicle") || lower.includes("exit")) {
      setSelectedCameraId("CAM-003");
      return;
    }
    if (lower.includes("payment") || lower.includes("person")) {
      setSelectedCameraId("CAM-002");
      return;
    }
    setSelectedCameraId("CAM-001");
  }

  async function registerCamera() {
    if (!newCamera.name || !newCamera.site || !newCamera.vendor || !newCamera.localIp) return;
    
    setIsRegistering(true);

    // Step 2: Hub validates the camera (Backend call)
    const validation = await BackendService.validateCamera({
      name: newCamera.name,
      brand: newCamera.vendor,
      location: newCamera.site,
      ip: newCamera.localIp,
      rtspPort: newCamera.port,
      username: newCamera.username,
      password: newCamera.password,
      onvifPort: newCamera.onvifPort,
      streamPath: newCamera.streamPath,
      recordingMode: newCamera.recordingMode,
    });

    if (!validation.success || !validation.data) {
      setIsRegistering(false);
      alert(`Camera validation failed: ${validation.error}`);
      return;
    }

    const id = `CAM-${String(cameras.length + 1).padStart(3, "0")}`;
    
    // Step 3: The stream is ingested by your Stream Gateway (Backend call)
    // This simulates the backend forking the stream for Live Preview (Job A), Recording (Job B), Analytics (Job C)
    const ingestion = await BackendService.startIngestion(id, newCamera);
    
    const setup = getSetupMeta(newCamera.setupType);
    // Use the backend provided URLs if available, otherwise fallback (simulating backend decision)
    const protocolPath = newCamera.playerMode; 

    const camera: CameraItem = {
      id,
      name: newCamera.name,
      site: newCamera.site,
      zone: newCamera.setupType === "option1" ? "Vehicle Zone" : "General Zone",
      vendor: newCamera.vendor,
      model: newCamera.cameraModel || "Custom Model",
      stream: newCamera.stream,
      streamUrl: protocolPath === "native-hls" ? ingestion.hlsUrl : ingestion.webRtcUrl,
      status: validation.data.status === "Connected" ? "Online" : "Offline",
      lastSeen: "Just now",
      health: 95,
      tags: [newCamera.lprMode === "none" ? "Standard" : "LPR", "Indexed", "Registered"],
      setupType: setup.setupLabel,
      exposureMode: getExposureMode(newCamera.setupType),
      retention: newCamera.retention,
      indexing: getIndexingLabel(newCamera.indexingProfile),
      protocolPath,
      gatewayId: newCamera.gatewayId || `GW-${id}`,
      locationType: newCamera.setupType === "option1" ? "Vehicle" : "Building",
      codec: validation.data.codec,
      resolution: validation.data.resolution,
    };

    setCameras((prev) => [camera, ...prev]);
    setSelectedCameraId(id);
    setNewCamera(defaultNewCamera);
    setIsRegistering(false);
    setIsDialogOpen(false);
  }

  return (
    <div className={`min-h-screen transition-colors duration-300 ${isDarkMode ? "bg-[#0f172a] text-slate-100" : "bg-slate-50 text-slate-900"}`}>
      <div className="border-b bg-white dark:bg-slate-900 dark:border-slate-800 transition-colors">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-slate-900 p-2 text-white">
              <Camera className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-semibold">DETECTA</h1>
              <p className="text-sm text-slate-500">Production-grade Azure-ready frontend prototype with real player integration structure for HLS, WebRTC and RTSP bridge workflows.</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => setIsDarkMode(!isDarkMode)} className="rounded-full text-slate-500 dark:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </Button>
            <Badge variant="outline" className="rounded-full px-3 py-1 dark:border-slate-700 dark:text-slate-300">Azure-ready frontend</Badge>
            <Button className="rounded-2xl dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-700 transition-colors"><Cloud className="mr-2 h-4 w-4" /> Production architecture embedded</Button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 py-6">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total Cameras" value={cameras.length} subtitle="Any manufacturer onboarding" icon={Camera} />
          <StatCard title="Online" value={onlineCount} subtitle={`${warningCount} warning, ${offlineCount} offline`} icon={CheckCircle2} />
          <StatCard title="Indexed Events" value="1.28M" subtitle="Search-ready metadata and footage" icon={Database} />
          <StatCard title="Playback Modes" value="3" subtitle="HLS, WebRTC, RTSP bridge" icon={Video} />
        </div>

        {/*
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr,0.85fr]">
          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Sparkles className="h-4 w-4" /> Deployment Setups Covered</CardTitle>
              <CardDescription>Initial deployment patterns supported first, with an open pathway for NVR and larger edge estates later.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-2">
              {setupOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <div key={option.id} className="rounded-2xl border bg-white p-4">
                    <div className="flex items-start gap-3">
                      <div className="rounded-2xl bg-slate-100 p-3"><Icon className="h-5 w-5 text-slate-700" /></div>
                      <div>
                        <div className="font-semibold text-slate-900">{option.label}</div>
                        <div className="mt-1 text-sm text-slate-600">{option.summary}</div>
                      </div>
                    </div>
                    <div className="mt-3 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600">{option.exposure}</div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card className="rounded-2xl shadow-sm">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><ShieldCheck className="h-4 w-4" /> Production Frontend Principles</CardTitle>
              <CardDescription>Optimised for Azure-hosted APIs, relay services, token-based playback and multi-tenant camera operations.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <FlowStep icon={Server} title="Typed domain model" body="Camera registry, stream metadata, playback mode and onboarding state are modelled explicitly for reliable UI behaviour." />
              <FlowStep icon={Video} title="Player integration shell" body="Frontend is ready to bind HLS URLs, WebRTC signalling endpoints or RTSP bridge outputs without redesigning the UI." />
              <FlowStep icon={Cloud} title="Azure-aligned hosting" body="Designed for Azure App Service or Static Web Apps calling Azure Functions, AKS relay services, storage and token-secured APIs." />
              <FlowStep icon={Settings2} title="Operational resilience" body="Handles empty states, reconnect states, offline cameras and protocol-aware playback messaging." />
            </CardContent>
          </Card>
        </div>
        */}

        <div className="mt-6 grid gap-6 xl:grid-cols-[340px,1fr]">
          <Card className="rounded-2xl shadow-sm bg-white dark:bg-slate-900 dark:border-slate-800 transition-colors">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Filter className="h-4 w-4" /> Camera Registry</CardTitle>
              <CardDescription>Search, filter and onboard cameras from mixed field deployments.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by site, camera, setup, tag or vendor" className="rounded-xl dark:bg-slate-950 dark:border-slate-700 dark:text-white" />

              <div className="grid grid-cols-1 gap-2">
                <Select value={setupFilter} onValueChange={setSetupFilter}>
                  <SelectTrigger className="rounded-xl dark:bg-slate-950 dark:border-slate-700"><SelectValue placeholder="Setup Type" /></SelectTrigger>
                  <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                    <SelectItem value="all">All setups</SelectItem>
                    <SelectItem value="Vehicle PoE Kit">Vehicle PoE Kit</SelectItem>
                    <SelectItem value="Wi-Fi Hotspot">Wi-Fi Hotspot</SelectItem>
                    <SelectItem value="Wi-Fi Dongle">Wi-Fi Dongle</SelectItem>
                    <SelectItem value="Building Gateway">Building Gateway</SelectItem>
                    <SelectItem value="Custom / Any Manufacturer">Custom / Any Manufacturer</SelectItem>
                  </SelectContent>
                </Select>

                <div className="grid grid-cols-2 gap-2">
                  <Select value={vendor} onValueChange={setVendor}>
                    <SelectTrigger className="rounded-xl dark:bg-slate-950 dark:border-slate-700"><SelectValue placeholder="Vendor" /></SelectTrigger>
                    <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                      <SelectItem value="all">All vendors</SelectItem>
                      <SelectItem value="Axis">Axis</SelectItem>
                      <SelectItem value="Hikvision">Hikvision</SelectItem>
                      <SelectItem value="Milesight">Milesight</SelectItem>
                      <SelectItem value="Hanwha">Hanwha</SelectItem>
                      <SelectItem value="Generic">Generic</SelectItem>
                      <SelectItem value="PMC">PMC</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={streamType} onValueChange={setStreamType}>
                    <SelectTrigger className="rounded-xl dark:bg-slate-950 dark:border-slate-700"><SelectValue placeholder="Stream" /></SelectTrigger>
                    <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                      <SelectItem value="all">All streams</SelectItem>
                      <SelectItem value="RTSP">RTSP</SelectItem>
                      <SelectItem value="ONVIF">ONVIF</SelectItem>
                      <SelectItem value="SRT">SRT</SelectItem>
                      <SelectItem value="WebRTC">WebRTC</SelectItem>
                      <SelectItem value="HLS">HLS</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="max-h-[780px] space-y-3 overflow-auto pr-1">
                {filteredCameras.length === 0 ? (
                  <div className="rounded-2xl border border-dashed bg-white dark:bg-slate-950 dark:border-slate-800 p-6 text-sm text-slate-500">No cameras match the current filters.</div>
                ) : (
                  filteredCameras.map((camera) => (
                    <motion.button
                      key={camera.id}
                      whileHover={{ y: -1 }}
                      onClick={() => setSelectedCameraId(camera.id)}
                      className={`w-full rounded-2xl border p-4 text-left transition ${selectedCameraId === camera.id ? "border-slate-900 bg-slate-900 text-white dark:border-emerald-500 dark:bg-emerald-950/30" : "bg-white dark:bg-slate-950 dark:border-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-900"}`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-semibold">{camera.name}</div>
                          <div className={`mt-1 text-xs ${selectedCameraId === camera.id ? "text-slate-300 dark:text-emerald-200" : "text-slate-500 dark:text-slate-400"}`}>{camera.site} · {camera.zone} · {camera.id}</div>
                        </div>
                        <div>{selectedCameraId === camera.id ? <Badge className="rounded-full bg-white text-slate-900 dark:bg-emerald-400 dark:text-slate-900">Selected</Badge> : <StatusBadge status={camera.status} />}</div>
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className={`rounded-full ${selectedCameraId === camera.id ? "border-slate-600 text-slate-200" : ""}`}>{camera.setupType}</Badge>
                        <Badge variant="outline" className={`rounded-full ${selectedCameraId === camera.id ? "border-slate-600 text-slate-200" : ""}`}>{getPlayerModeLabel(camera.protocolPath)}</Badge>
                        {camera.tags.map((tag) => (
                          <Badge key={tag} variant="outline" className={`rounded-full ${selectedCameraId === camera.id ? "border-slate-600 text-slate-200" : ""}`}>{tag}</Badge>
                        ))}
                        {camera.codec && <Badge variant="outline" className="border-slate-200 bg-slate-100 text-slate-700">{camera.codec}</Badge>}
                      </div>
                    </motion.button>
                  ))
                )}
              </div>

              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full rounded-2xl dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200"><Plus className="mr-2 h-4 w-4" /> Register Camera / Ingestion Setup</Button>
                </DialogTrigger>
                <DialogContent className="max-h-[90vh] overflow-auto rounded-2xl sm:max-w-4xl dark:bg-slate-950 dark:border-slate-800">
                  <DialogHeader>
                    <DialogTitle>Register camera and build the ingestion path</DialogTitle>
                    <DialogDescription>Production-grade frontend form for Azure-hosted ingestion services, playback manifests and relay endpoints.</DialogDescription>
                  </DialogHeader>

                  <div className="grid gap-6 py-2 lg:grid-cols-[1.05fr,0.95fr]">
                    <div className="space-y-4">
                      <div className="rounded-2xl border bg-slate-50 dark:bg-slate-900 dark:border-slate-800 p-4">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">Setup Type</div>
                        <div className="mt-3 grid gap-2">
                          <Select value={newCamera.setupType} onValueChange={(value) => setNewCamera({ ...newCamera, setupType: value })}>
                            <SelectTrigger className="bg-white dark:bg-slate-950 dark:border-slate-700"><SelectValue /></SelectTrigger>
                            <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                              <SelectItem value="option1">Option 1 - Vehicle PoE Kit</SelectItem>
                              <SelectItem value="option2">Option 2 - Wi-Fi Camera + Phone Hotspot</SelectItem>
                              <SelectItem value="option3">Option 3 - Wi-Fi Camera + USB Wi-Fi Dongle</SelectItem>
                              <SelectItem value="custom">Custom / Any Manufacturer</SelectItem>
                            </SelectContent>
                          </Select>
                          <div className="rounded-xl bg-white dark:bg-slate-950 p-3 text-sm text-slate-600 dark:text-slate-400">
                            <div className="font-semibold text-slate-900 dark:text-slate-200">{selectedSetupOption.label}</div>
                            <div className="mt-1">{selectedSetupOption.summary}</div>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <Input placeholder="Camera name" value={newCamera.name} onChange={(e) => setNewCamera({ ...newCamera, name: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                        <Input placeholder="Site / location / vehicle" value={newCamera.site} onChange={(e) => setNewCamera({ ...newCamera, site: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                        <Select value={newCamera.vendor} onValueChange={(value) => setNewCamera({ ...newCamera, vendor: value })}>
                          <SelectTrigger className="dark:bg-slate-950 dark:border-slate-700"><SelectValue /></SelectTrigger>
                          <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                            <SelectItem value="Generic">Generic</SelectItem>
                            <SelectItem value="PMC">PMC</SelectItem>
                            <SelectItem value="Milesight">Milesight</SelectItem>
                            <SelectItem value="Axis">Axis</SelectItem>
                            <SelectItem value="Hikvision">Hikvision</SelectItem>
                            <SelectItem value="Hanwha">Hanwha</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input placeholder="Camera model" value={newCamera.cameraModel} onChange={(e) => setNewCamera({ ...newCamera, cameraModel: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <Select
                          value={newCamera.stream}
                          onValueChange={(value: StreamType) => setNewCamera({ ...newCamera, stream: value, playerMode: getSuggestedProtocol(value) })}
                        >
                          <SelectTrigger className="dark:bg-slate-950 dark:border-slate-700"><SelectValue /></SelectTrigger>
                          <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                            <SelectItem value="RTSP">RTSP</SelectItem>
                            <SelectItem value="ONVIF">ONVIF</SelectItem>
                            <SelectItem value="SRT">SRT</SelectItem>
                            <SelectItem value="WebRTC">WebRTC</SelectItem>
                            <SelectItem value="HLS">HLS</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={newCamera.lprMode} onValueChange={(value) => setNewCamera({ ...newCamera, lprMode: value })}>
                          <SelectTrigger className="dark:bg-slate-950 dark:border-slate-700"><SelectValue /></SelectTrigger>
                          <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                            <SelectItem value="none">No LPR</SelectItem>
                            <SelectItem value="edge_lpr">Run platform LPR</SelectItem>
                            <SelectItem value="camera_lpr">Use camera LPR metadata</SelectItem>
                          </SelectContent>
                        </Select>
                        <Select value={newCamera.connectivitySource} onValueChange={(value) => setNewCamera({ ...newCamera, connectivitySource: value })}>
                          <SelectTrigger className="dark:bg-slate-950 dark:border-slate-700"><SelectValue /></SelectTrigger>
                          <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                            <SelectItem value="router">Router / Gateway</SelectItem>
                            <SelectItem value="hotspot">Phone Hotspot</SelectItem>
                            <SelectItem value="dongle">USB Wi-Fi Dongle</SelectItem>
                            <SelectItem value="direct">Direct Internet</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <Select value={newCamera.playerMode} onValueChange={(value: PlayerMode) => setNewCamera({ ...newCamera, playerMode: value })}>
                          <SelectTrigger className="dark:bg-slate-950 dark:border-slate-700"><SelectValue /></SelectTrigger>
                          <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                            <SelectItem value="native-hls">Native HLS Playback</SelectItem>
                            <SelectItem value="webrtc">WebRTC Session</SelectItem>
                            <SelectItem value="rtsp-bridge">RTSP Bridge via HLS/WebRTC</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input placeholder="Public playback URL (optional)" value={newCamera.publicPlaybackUrl} onChange={(e) => setNewCamera({ ...newCamera, publicPlaybackUrl: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                      </div>

                      <div className="rounded-2xl border bg-white dark:bg-slate-900 dark:border-slate-800 p-4">
                        <div className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Local Camera Details</div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Input placeholder="Local IP e.g. 192.168.0.50" value={newCamera.localIp} onChange={(e) => setNewCamera({ ...newCamera, localIp: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                          <Input placeholder="Port" value={newCamera.port} onChange={(e) => setNewCamera({ ...newCamera, port: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                          <Input placeholder="ONVIF Port (Default 80)" value={newCamera.onvifPort} onChange={(e) => setNewCamera({ ...newCamera, onvifPort: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                          <Input placeholder="Username" value={newCamera.username} onChange={(e) => setNewCamera({ ...newCamera, username: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                          <Input type="password" placeholder="Password" value={newCamera.password} onChange={(e) => setNewCamera({ ...newCamera, password: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                          <Input placeholder="Stream path e.g. /stream1" value={newCamera.streamPath} onChange={(e) => setNewCamera({ ...newCamera, streamPath: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                          <Input placeholder="Gateway / Router ID" value={newCamera.gatewayId} onChange={(e) => setNewCamera({ ...newCamera, gatewayId: e.target.value })} className="dark:bg-slate-950 dark:border-slate-700" />
                        </div>
                      </div>

                      <div className="rounded-2xl border bg-white dark:bg-slate-900 dark:border-slate-800 p-4">
                        <div className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Platform Policies</div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Select value={newCamera.retention} onValueChange={(value) => setNewCamera({ ...newCamera, retention: value })}>
                            <SelectTrigger className="dark:bg-slate-950 dark:border-slate-700"><SelectValue /></SelectTrigger>
                            <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                              <SelectItem value="7 days">7 days</SelectItem>
                              <SelectItem value="14 days">14 days</SelectItem>
                              <SelectItem value="30 days">30 days</SelectItem>
                              <SelectItem value="90 days">90 days</SelectItem>
                            </SelectContent>
                          </Select>
                          <Select value={newCamera.recordingMode} onValueChange={(value) => setNewCamera({ ...newCamera, recordingMode: value })}>
                            <SelectTrigger className="dark:bg-slate-950 dark:border-slate-700"><SelectValue placeholder="Recording Mode" /></SelectTrigger>
                            <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                              <SelectItem value="Continuous">Continuous Recording</SelectItem>
                              <SelectItem value="Motion Only">Motion Only</SelectItem>
                              <SelectItem value="Event Based">Event Based Only</SelectItem>
                              <SelectItem value="Scheduled">Scheduled (9am-5pm)</SelectItem>
                            </SelectContent>
                          </Select>
                          <Select value={newCamera.indexingProfile} onValueChange={(value) => setNewCamera({ ...newCamera, indexingProfile: value })}>
                            <SelectTrigger className="dark:bg-slate-950 dark:border-slate-700"><SelectValue /></SelectTrigger>
                            <SelectContent className="bg-white dark:bg-slate-950 dark:border-slate-800">
                              <SelectItem value="vehicle_plate_motion">Vehicle + Plate + Motion</SelectItem>
                              <SelectItem value="motion_person">Motion + Person</SelectItem>
                              <SelectItem value="custom">Custom Indexing</SelectItem>
                            </SelectContent>
                          </Select>

                          {(newCamera.connectivitySource === "hotspot" || newCamera.setupType === "option2") && (
                            <Input className="sm:col-span-2 dark:bg-slate-950 dark:border-slate-700" placeholder="Hotspot SSID / label" value={newCamera.hotspotName} onChange={(e) => setNewCamera({ ...newCamera, hotspotName: e.target.value })} />
                          )}
                        </div>
                      </div>

                      <Button onClick={registerCamera} disabled={isRegistering} className="w-full rounded-2xl dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-700">
                        {isRegistering ? (
                          <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Validating & Ingesting...</>
                        ) : (
                          <><Plus className="mr-2 h-4 w-4" /> Save setup and onboard</>
                        )}
                      </Button>
                    </div>

                    <div className="space-y-4">
                      <div className="rounded-2xl border bg-slate-50 dark:bg-slate-900 dark:border-slate-800 p-4">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><Sparkles className="h-4 w-4" /> Playback Readiness</div>
                        <div className="mt-3 space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-400">
                          <div className="rounded-xl bg-white dark:bg-slate-950 p-3">Frontend can bind directly to Azure-hosted HLS manifest URLs.</div>
                          <div className="rounded-xl bg-white dark:bg-slate-950 p-3">WebRTC mode expects a signalling service and TURN/STUN configuration from backend infrastructure.</div>
                          <div className="rounded-xl bg-white dark:bg-slate-950 p-3">RTSP and SRT modes are represented as relay-backed playback through HLS or WebRTC bridge services.</div>
                          <div className="rounded-xl bg-white dark:bg-slate-950 p-3">The UI already supports protocol-specific status messaging and playback mode selection.</div>
                        </div>
                      </div>

                      <div className="rounded-2xl border bg-white dark:bg-slate-900 dark:border-slate-800 p-4">
                        <div className="mb-3 text-sm font-semibold text-slate-900 dark:text-slate-100">Simulated Azure Path</div>
                        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
                          <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-950 p-3"><Camera className="h-4 w-4 text-slate-700 dark:text-slate-300" /> Camera source <ArrowRight className="h-4 w-4" /> {newCamera.localIp || "local IP"}</div>
                          <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-950 p-3"><Router className="h-4 w-4 text-slate-700 dark:text-slate-300" /> Connectivity <ArrowRight className="h-4 w-4" /> {getConnectivityLabel(newCamera.connectivitySource)}</div>
                          <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-950 p-3"><Network className="h-4 w-4 text-slate-700 dark:text-slate-300" /> Playback mode <ArrowRight className="h-4 w-4" /> {getPlayerModeLabel(newCamera.playerMode)}</div>
                          <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-950 p-3"><Cloud className="h-4 w-4 text-slate-700 dark:text-slate-300" /> Azure services <ArrowRight className="h-4 w-4" /> Functions / AKS relay / Blob / CDN / App Service</div>
                          <div className="flex items-center gap-3 rounded-xl bg-slate-50 dark:bg-slate-950 p-3"><HardDrive className="h-4 w-4 text-slate-700 dark:text-slate-300" /> Retention <ArrowRight className="h-4 w-4" /> {newCamera.retention}</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>

          <div className="space-y-6">
            <Card className="rounded-2xl shadow-sm bg-white dark:bg-slate-900 dark:border-slate-800 transition-colors">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Search className="h-4 w-4" /> Query Footage</CardTitle>
                <CardDescription>Search indexed footage in natural language and route the operator to the right live or playback context.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex flex-col gap-3 xl:flex-row">
                  <div className="flex-1"><Input value={query} onChange={(e) => setQuery(e.target.value)} className="rounded-xl dark:bg-slate-950 dark:border-slate-700 dark:text-white" /></div>
                  <Button onClick={runQuery} className="rounded-2xl dark:bg-emerald-600 dark:text-white dark:hover:bg-emerald-700"><PlayCircle className="mr-2 h-4 w-4" /> Run Query</Button>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {queryExamples.map((item) => (
                    <button key={item} onClick={() => setQuery(item)} className="rounded-full border px-3 py-1 text-sm text-slate-600 dark:text-slate-400 dark:border-slate-700 dark:hover:bg-slate-800 hover:bg-slate-50">{item}</button>
                  ))}
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-[1.3fr,0.7fr]">
              <Card className="overflow-hidden rounded-2xl shadow-sm bg-white dark:bg-slate-900 dark:border-slate-800 transition-colors">
                <CardHeader>
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <CardTitle className="flex items-center gap-2"><Eye className="h-4 w-4" /> Live View & Playback</CardTitle>
                      <CardDescription>{selectedCamera.name} · {selectedCamera.site} · {selectedCamera.zone}</CardDescription>
                    </div>
                    <StatusBadge status={selectedCamera.status} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <LivePlayerShell camera={selectedCamera} />

                  <div className="grid gap-4 md:grid-cols-4">
                    <div className="rounded-2xl border p-4 dark:border-slate-800">
                      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Server className="h-4 w-4" /> Vendor</div>
                      <div className="mt-1 font-semibold dark:text-slate-200">{selectedCamera.vendor}</div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-500">{selectedCamera.model}</div>
                    </div>
                    <div className="rounded-2xl border p-4 dark:border-slate-800">
                      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Wifi className="h-4 w-4" /> Last Seen</div>
                      <div className="mt-1 font-semibold dark:text-slate-200">{selectedCamera.lastSeen}</div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-500">{selectedCamera.gatewayId}</div>
                    </div>
                    <div className="rounded-2xl border p-4 dark:border-slate-800">
                      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Activity className="h-4 w-4" /> Health</div>
                      <div className="mt-2"><Progress value={selectedCamera.health} /></div>
                      <div className="mt-2 font-semibold dark:text-slate-200">{selectedCamera.health}%</div>
                    </div>
                    <div className="rounded-2xl border p-4 dark:border-slate-800">
                      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Eye className="h-4 w-4" /> Stream Info</div>
                      <div className="mt-1 font-semibold dark:text-slate-200">{selectedCamera.resolution || "Unknown"}</div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-500">{selectedCamera.codec || "Detecting..."}</div>
                    </div>
                    <div className="rounded-2xl border p-4 dark:border-slate-800">
                      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><Radio className="h-4 w-4" /> Delivery</div>
                      <div className="mt-1 font-semibold dark:text-slate-200">{getPlayerModeLabel(selectedCamera.protocolPath)}</div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-500">{selectedCamera.locationType}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-2xl shadow-sm bg-white dark:bg-slate-900 dark:border-slate-800 transition-colors">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Settings2 className="h-4 w-4" /> Selected Camera Runtime</CardTitle>
                  <CardDescription>Playback, ingestion and storage details for the selected source.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-sm text-slate-600 dark:text-slate-400">
                  <div className="rounded-2xl border p-4 dark:border-slate-800"><div className="font-semibold text-slate-900 dark:text-slate-200">Setup Type</div><div className="mt-2">{selectedCamera.setupType}</div></div>
                  <div className="rounded-2xl border p-4 dark:border-slate-800"><div className="font-semibold text-slate-900 dark:text-slate-200">Exposure Mode</div><div className="mt-2">{selectedCamera.exposureMode}</div></div>
                  <div className="rounded-2xl border p-4 dark:border-slate-800"><div className="font-semibold text-slate-900 dark:text-slate-200">Player Mode</div><div className="mt-2">{getPlayerModeLabel(selectedCamera.protocolPath)}</div></div>
                  <div className="rounded-2xl border p-4 dark:border-slate-800"><div className="font-semibold text-slate-900 dark:text-slate-200">Storage Policy</div><div className="mt-2">{selectedCamera.retention}</div></div>
                  <div className="rounded-2xl border p-4 dark:border-slate-800"><div className="font-semibold text-slate-900 dark:text-slate-200">Indexing Profile</div><div className="mt-2">{selectedCamera.indexing}</div></div>
                </CardContent>
              </Card>
            </div>

            {/*
            <Card className="rounded-2xl shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2"><Cloud className="h-4 w-4" /> Azure Hosting Blueprint</CardTitle>
                <CardDescription>Frontend structure is aligned to a high-performance Azure deployment model.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 lg:grid-cols-5">
                  <div className="rounded-2xl border p-4"><div className="flex items-center gap-2 font-semibold text-slate-900"><Cloud className="h-4 w-4" /> Frontend</div><p className="mt-3 text-sm leading-6 text-slate-600">Host on Azure Static Web Apps or App Service with CDN and environment-based API endpoints.</p></div>
                  <div className="rounded-2xl border p-4"><div className="flex items-center gap-2 font-semibold text-slate-900"><Server className="h-4 w-4" /> API</div><p className="mt-3 text-sm leading-6 text-slate-600">Azure Functions or containerised API for camera registry, query orchestration and token issuance.</p></div>
                  <div className="rounded-2xl border p-4"><div className="flex items-center gap-2 font-semibold text-slate-900"><Video className="h-4 w-4" /> Media</div><p className="mt-3 text-sm leading-6 text-slate-600">AKS or container apps for stream relay, RTSP bridge, WebRTC signalling and HLS packaging.</p></div>
                  <div className="rounded-2xl border p-4"><div className="flex items-center gap-2 font-semibold text-slate-900"><HardDrive className="h-4 w-4" /> Storage</div><p className="mt-3 text-sm leading-6 text-slate-600">Azure Blob for clips and manifests, plus metadata in SQL or Cosmos DB.</p></div>
                  <div className="rounded-2xl border p-4"><div className="flex items-center gap-2 font-semibold text-slate-900"><ShieldCheck className="h-4 w-4" /> Security</div><p className="mt-3 text-sm leading-6 text-slate-600">AAD/B2C auth, signed playback URLs, tenant isolation and managed identity for service access.</p></div>
                </div>
              </CardContent>
            </Card>
            */}

            {/*
            <Card className="rounded-2xl shadow-sm">
              <CardHeader>
                <CardTitle>Events, Analysis and Verification</CardTitle>
                <CardDescription>Structured event feed plus production-readiness checks for the hosted prototype.</CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="events">
                  <TabsList className="rounded-xl">
                    <TabsTrigger value="events">Event Feed</TabsTrigger>
                    <TabsTrigger value="analysis">Analysis Summary</TabsTrigger>
                    <TabsTrigger value="checks">Production Checks</TabsTrigger>
                  </TabsList>

                  <TabsContent value="events" className="mt-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Time</TableHead>
                          <TableHead>Camera</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Summary</TableHead>
                          <TableHead>Confidence</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {mockEvents.map((event) => (
                          <TableRow key={event.id} className={event.queryMatch ? "bg-slate-50" : ""}>
                            <TableCell>{event.time}</TableCell>
                            <TableCell>{event.camera}</TableCell>
                            <TableCell>{event.type}</TableCell>
                            <TableCell>{event.summary}</TableCell>
                            <TableCell>{event.confidence}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TabsContent>

                  <TabsContent value="analysis" className="mt-4">
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="rounded-2xl border p-4"><div className="text-sm text-slate-500">Matched Cameras</div><div className="mt-2 text-2xl font-semibold">3</div></div>
                      <div className="rounded-2xl border p-4"><div className="text-sm text-slate-500">Relevant Clips</div><div className="mt-2 text-2xl font-semibold">18</div></div>
                      <div className="rounded-2xl border p-4"><div className="text-sm text-slate-500">Detected Entities</div><div className="mt-2 text-2xl font-semibold">45</div></div>
                    </div>
                    <div className="mt-4 rounded-2xl border p-5 text-sm text-slate-600">
                      Query engine interpretation: search terms map to structured filters, time windows, indexed detections and semantic retrieval over event summaries. In production, this frontend would call Azure-hosted APIs for query parsing, clip retrieval and playback token generation.
                    </div>
                  </TabsContent>

                  <TabsContent value="checks" className="mt-4">
                    <div className="grid gap-3">
                      {productionReadinessChecks.map((check, index) => (
                        <div key={check} className="rounded-2xl border p-4 text-sm text-slate-700">
                          <div className="font-semibold text-slate-900">Check {index + 1}</div>
                          <p className="mt-2 leading-6">{check}</p>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
            */}

            {/*
            <div className="grid gap-6 lg:grid-cols-3">
              <Card className="rounded-2xl shadow-sm">
                <CardHeader><CardTitle className="text-base">Frontend Ready Now</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm text-slate-600">
                  <div className="rounded-xl border p-3">Stable camera registry and onboarding flow</div>
                  <div className="rounded-xl border p-3">Protocol-aware player integration shell</div>
                  <div className="rounded-xl border p-3">HLS-compatible embedded playback</div>
                  <div className="rounded-xl border p-3">Azure hosting blueprint included</div>
                </CardContent>
              </Card>
              <Card className="rounded-2xl shadow-sm">
                <CardHeader><CardTitle className="text-base">Backend Interfaces Expected</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm text-slate-600">
                  <div className="rounded-xl border p-3">Camera registry API</div>
                  <div className="rounded-xl border p-3">Playback token or manifest API</div>
                  <div className="rounded-xl border p-3">WebRTC signalling endpoints</div>
                  <div className="rounded-xl border p-3">Search and clip retrieval API</div>
                </CardContent>
              </Card>
              <Card className="rounded-2xl shadow-sm">
                <CardHeader><CardTitle className="text-base">Next Production Step</CardTitle></CardHeader>
                <CardContent className="space-y-3 text-sm text-slate-600">
                  <div className="rounded-xl border p-3">Split into app shell + domain components</div>
                  <div className="rounded-xl border p-3">Add zod/react-hook-form validation</div>
                  <div className="rounded-xl border p-3">Wire to Azure APIs and auth</div>
                  <div className="rounded-xl border p-3">Add real stream relay and playback tokens</div>
                </CardContent>
              </Card>
            </div>
            */}
          </div>
        </div>
      </div>

      <footer className="border-t bg-white dark:bg-slate-900 dark:border-slate-800 py-8 transition-colors">
        <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            <span>Citipark</span>
            <span>Parkify</span>
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-500">
            &copy; {new Date().getFullYear()} DETECTA. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
}
