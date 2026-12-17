"use client";

import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  type ChangeEvent,
} from "react";
import {
  Download,
  Copy,
  Check,
  QrCode,
  Palette,
  RefreshCw,
  Upload,
  X,
  ChevronDown,
  Link,
  Type,
  Wifi,
  Mail,
  Phone,
  MessageSquare,
  MapPin,
  Calendar,
  Share2,
  User,
  AlertTriangle,
  Info,
  Image as ImageIcon,
  Sparkles,
  Shield,
} from "lucide-react";

/* ════════════════════════════════════════════
   Types
   ════════════════════════════════════════════ */

type ContentType =
  | "url"
  | "text"
  | "wifi"
  | "vcard"
  | "email"
  | "phone"
  | "sms"
  | "whatsapp"
  | "location"
  | "event"
  | "social";

type DotStyle = "square" | "dots" | "rounded" | "extra-rounded" | "classy" | "classy-rounded";
type CornerSquareStyle = "square" | "extra-rounded" | "dot";
type CornerDotStyle = "square" | "dot";
type ECLevel = "L" | "M" | "Q" | "H";

interface WifiData {
  ssid: string;
  password: string;
  encryption: "WPA" | "WEP" | "nopass";
  hidden: boolean;
}

interface VCardData {
  firstName: string;
  lastName: string;
  organization: string;
  title: string;
  phone: string;
  mobile: string;
  email: string;
  website: string;
  street: string;
  city: string;
  state: string;
  zip: string;
  country: string;
}

interface EmailData {
  address: string;
  subject: string;
  body: string;
}

interface SmsData {
  phone: string;
  message: string;
}

interface WhatsAppData {
  phone: string;
  message: string;
}

interface LocationData {
  latitude: string;
  longitude: string;
  query: string;
}

interface EventData {
  title: string;
  location: string;
  startDate: string;
  startTime: string;
  endDate: string;
  endTime: string;
  description: string;
}

interface ContentTypeConfig {
  id: ContentType;
  label: string;
  icon: typeof Link;
  description: string;
}

/* ════════════════════════════════════════════
   Constants
   ════════════════════════════════════════════ */

const CONTENT_TYPES: ContentTypeConfig[] = [
  { id: "url", label: "URL", icon: Link, description: "Website link" },
  { id: "text", label: "Text", icon: Type, description: "Plain text" },
  { id: "wifi", label: "WiFi", icon: Wifi, description: "Network credentials" },
  { id: "vcard", label: "vCard", icon: User, description: "Contact card" },
  { id: "email", label: "Email", icon: Mail, description: "Email address" },
  { id: "phone", label: "Phone", icon: Phone, description: "Phone number" },
  { id: "sms", label: "SMS", icon: MessageSquare, description: "Text message" },
  { id: "whatsapp", label: "WhatsApp", icon: MessageSquare, description: "WhatsApp message" },
  { id: "location", label: "Location", icon: MapPin, description: "Map coordinates" },
  { id: "event", label: "Event", icon: Calendar, description: "Calendar event" },
  { id: "social", label: "Social", icon: Share2, description: "Social media link" },
];

const COLOR_PRESETS = [
  { fg: "#000000", bg: "#ffffff", label: "Classic Black" },
  { fg: "#1e3a5f", bg: "#ffffff", label: "Navy" },
  { fg: "#4f46e5", bg: "#ffffff", label: "Indigo" },
  { fg: "#166534", bg: "#ffffff", label: "Forest" },
  { fg: "#2563eb", bg: "#ffffff", label: "Blue" },
  { fg: "#0d9488", bg: "#ffffff", label: "Teal" },
  { fg: "#7c3aed", bg: "#ffffff", label: "Purple" },
  { fg: "#dc2626", bg: "#ffffff", label: "Red" },
  { fg: "#000000", bg: "#fef3c7", label: "Warm" },
  { fg: "#ffffff", bg: "#1e293b", label: "Dark" },
];

const DOT_STYLES: { value: DotStyle; label: string }[] = [
  { value: "square", label: "Square" },
  { value: "dots", label: "Dots" },
  { value: "rounded", label: "Rounded" },
  { value: "extra-rounded", label: "Pill" },
  { value: "classy", label: "Classy" },
  { value: "classy-rounded", label: "Elegant" },
];

const CORNER_SQUARE_STYLES: { value: CornerSquareStyle; label: string }[] = [
  { value: "square", label: "Square" },
  { value: "extra-rounded", label: "Rounded" },
  { value: "dot", label: "Circle" },
];

const CORNER_DOT_STYLES: { value: CornerDotStyle; label: string }[] = [
  { value: "square", label: "Square" },
  { value: "dot", label: "Circle" },
];

const EC_LEVELS: { value: ECLevel; label: string; recovery: string }[] = [
  { value: "L", label: "Low", recovery: "~7% recovery" },
  { value: "M", label: "Medium", recovery: "~15% recovery" },
  { value: "Q", label: "Quartile", recovery: "~25% recovery" },
  { value: "H", label: "High", recovery: "~30% recovery" },
];

const DESIGN_PRESETS = [
  {
    label: "Classic",
    dotStyle: "square" as DotStyle,
    cornerSquareStyle: "square" as CornerSquareStyle,
    cornerDotStyle: "square" as CornerDotStyle,
    fg: "#000000",
    bg: "#ffffff",
  },
  {
    label: "Modern",
    dotStyle: "rounded" as DotStyle,
    cornerSquareStyle: "extra-rounded" as CornerSquareStyle,
    cornerDotStyle: "dot" as CornerDotStyle,
    fg: "#1e3a5f",
    bg: "#ffffff",
  },
  {
    label: "Soft",
    dotStyle: "dots" as DotStyle,
    cornerSquareStyle: "dot" as CornerSquareStyle,
    cornerDotStyle: "dot" as CornerDotStyle,
    fg: "#4f46e5",
    bg: "#ffffff",
  },
  {
    label: "Bold",
    dotStyle: "extra-rounded" as DotStyle,
    cornerSquareStyle: "extra-rounded" as CornerSquareStyle,
    cornerDotStyle: "dot" as CornerDotStyle,
    fg: "#2563eb",
    bg: "#ffffff",
  },
  {
    label: "Elegant",
    dotStyle: "classy-rounded" as DotStyle,
    cornerSquareStyle: "extra-rounded" as CornerSquareStyle,
    cornerDotStyle: "dot" as CornerDotStyle,
    fg: "#166534",
    bg: "#ffffff",
  },
];

const SOCIAL_PLATFORMS = [
  { label: "Instagram", prefix: "https://instagram.com/", placeholder: "username" },
  { label: "Facebook", prefix: "https://facebook.com/", placeholder: "username or page" },
  { label: "LinkedIn", prefix: "https://linkedin.com/in/", placeholder: "username" },
  { label: "YouTube", prefix: "https://youtube.com/@", placeholder: "channel" },
  { label: "TikTok", prefix: "https://tiktok.com/@", placeholder: "username" },
  { label: "X (Twitter)", prefix: "https://x.com/", placeholder: "username" },
  { label: "GitHub", prefix: "https://github.com/", placeholder: "username" },
  { label: "Custom URL", prefix: "", placeholder: "https://example.com/profile" },
];

/* ════════════════════════════════════════════
   Payload Generators
   ════════════════════════════════════════════ */

function escapeWifi(str: string): string {
  return str.replace(/([\\;,":.])/g, "\\$1");
}

function escapeVCard(str: string): string {
  return str.replace(/([,;\\])/g, "\\$1");
}

function formatICalDate(date: string, time: string): string {
  if (!date) return "";
  const d = date.replace(/-/g, "");
  if (!time) return d;
  const t = time.replace(/:/g, "") + "00";
  return d + "T" + t;
}

function generatePayload(
  type: ContentType,
  data: {
    url: string;
    text: string;
    wifi: WifiData;
    vcard: VCardData;
    email: EmailData;
    phone: string;
    sms: SmsData;
    whatsapp: WhatsAppData;
    location: LocationData;
    event: EventData;
    socialPlatform: number;
    socialHandle: string;
  }
): string {
  switch (type) {
    case "url":
      return data.url.trim();

    case "text":
      return data.text;

    case "wifi": {
      const w = data.wifi;
      if (!w.ssid.trim()) return "";
      const enc = w.encryption === "nopass" ? "nopass" : w.encryption;
      const pwd = w.encryption === "nopass" ? "" : `P:${escapeWifi(w.password)};`;
      const hidden = w.hidden ? "H:true;" : "";
      return `WIFI:T:${enc};S:${escapeWifi(w.ssid)};${pwd}${hidden};`;
    }

    case "vcard": {
      const v = data.vcard;
      if (!v.firstName.trim() && !v.lastName.trim()) return "";
      const lines = ["BEGIN:VCARD", "VERSION:3.0"];
      lines.push(`N:${escapeVCard(v.lastName)};${escapeVCard(v.firstName)};;;`);
      lines.push(`FN:${escapeVCard(`${v.firstName} ${v.lastName}`.trim())}`);
      if (v.organization) lines.push(`ORG:${escapeVCard(v.organization)}`);
      if (v.title) lines.push(`TITLE:${escapeVCard(v.title)}`);
      if (v.phone) lines.push(`TEL;TYPE=WORK,VOICE:${v.phone}`);
      if (v.mobile) lines.push(`TEL;TYPE=CELL:${v.mobile}`);
      if (v.email) lines.push(`EMAIL:${v.email}`);
      if (v.website) lines.push(`URL:${v.website}`);
      if (v.street || v.city || v.state || v.zip || v.country) {
        lines.push(`ADR;TYPE=WORK:;;${escapeVCard(v.street)};${escapeVCard(v.city)};${escapeVCard(v.state)};${escapeVCard(v.zip)};${escapeVCard(v.country)}`);
      }
      lines.push("END:VCARD");
      return lines.join("\n");
    }

    case "email": {
      const e = data.email;
      if (!e.address.trim()) return "";
      let mailto = `mailto:${e.address.trim()}`;
      const params: string[] = [];
      if (e.subject) params.push(`subject=${encodeURIComponent(e.subject)}`);
      if (e.body) params.push(`body=${encodeURIComponent(e.body)}`);
      if (params.length) mailto += "?" + params.join("&");
      return mailto;
    }

    case "phone":
      return data.phone.trim() ? `tel:${data.phone.trim()}` : "";

    case "sms": {
      const s = data.sms;
      if (!s.phone.trim()) return "";
      let sms = `smsto:${s.phone.trim()}`;
      if (s.message) sms += `:${s.message}`;
      return sms;
    }

    case "whatsapp": {
      const wa = data.whatsapp;
      if (!wa.phone.trim()) return "";
      const phone = wa.phone.replace(/[^0-9]/g, "");
      let url = `https://wa.me/${phone}`;
      if (wa.message) url += `?text=${encodeURIComponent(wa.message)}`;
      return url;
    }

    case "location": {
      const loc = data.location;
      if (loc.query.trim()) {
        return `https://maps.google.com/?q=${encodeURIComponent(loc.query.trim())}`;
      }
      if (loc.latitude.trim() && loc.longitude.trim()) {
        return `geo:${loc.latitude.trim()},${loc.longitude.trim()}`;
      }
      return "";
    }

    case "event": {
      const ev = data.event;
      if (!ev.title.trim()) return "";
      const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//ByteVerse//QR Generator//EN",
        "BEGIN:VEVENT",
      ];
      lines.push(`SUMMARY:${ev.title}`);
      if (ev.location) lines.push(`LOCATION:${ev.location}`);
      if (ev.startDate) lines.push(`DTSTART:${formatICalDate(ev.startDate, ev.startTime)}`);
      if (ev.endDate) lines.push(`DTEND:${formatICalDate(ev.endDate, ev.endTime)}`);
      if (ev.description) lines.push(`DESCRIPTION:${ev.description}`);
      lines.push("END:VEVENT", "END:VCALENDAR");
      return lines.join("\n");
    }

    case "social": {
      const platform = SOCIAL_PLATFORMS[data.socialPlatform];
      const handle = data.socialHandle.trim();
      if (!handle) return "";
      if (platform.prefix) {
        const cleaned = handle.replace(/^@/, "");
        return platform.prefix + cleaned;
      }
      return handle;
    }

    default:
      return "";
  }
}

/* ════════════════════════════════════════════
   Validation
   ════════════════════════════════════════════ */

function validatePayload(type: ContentType, payload: string): string | null {
  if (!payload.trim()) return "Please enter content to generate a QR code.";

  switch (type) {
    case "url":
      try {
        new URL(payload);
        return null;
      } catch {
        if (/^[a-zA-Z0-9][-a-zA-Z0-9]*\.[a-zA-Z]{2,}/.test(payload)) {
          return null; // Domain without protocol, we'll prepend https
        }
        return "Enter a valid URL (e.g., https://example.com).";
      }
    case "email":
      if (!payload.startsWith("mailto:") || !payload.includes("@"))
        return "Enter a valid email address.";
      return null;
    case "phone":
      if (payload.replace(/[^0-9+]/g, "").length < 5)
        return "Enter a valid phone number.";
      return null;
    case "location": {
      if (payload.startsWith("geo:")) {
        const [lat, lng] = payload.replace("geo:", "").split(",").map(Number);
        if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
          return "Enter valid coordinates (latitude: -90 to 90, longitude: -180 to 180).";
        }
      }
      return null;
    }
    default:
      return null;
  }
}

/* ════════════════════════════════════════════
   Collapsible Section
   ════════════════════════════════════════════ */

function Section({
  title,
  icon: Icon,
  defaultOpen = false,
  children,
}: {
  title: string;
  icon: typeof Palette;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-2 px-4 py-3 text-sm font-semibold hover:bg-muted/50 transition-colors"
      >
        <span className="flex items-center gap-2">
          <Icon size={15} className="text-primary" />
          {title}
        </span>
        <ChevronDown
          size={16}
          className={`text-muted-foreground transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="px-4 pb-4 space-y-4 border-t border-border pt-4">{children}</div>}
    </div>
  );
}

/* ════════════════════════════════════════════
   Main Component
   ════════════════════════════════════════════ */

export function QrCodeGeneratorTool() {
  /* ── State ── */
  const [contentType, setContentType] = useState<ContentType>("url");

  // Content data
  const [url, setUrl] = useState("https://www.byteverse.fyi");
  const [text, setText] = useState("");
  const [wifi, setWifi] = useState<WifiData>({ ssid: "", password: "", encryption: "WPA", hidden: false });
  const [vcard, setVcard] = useState<VCardData>({
    firstName: "", lastName: "", organization: "", title: "",
    phone: "", mobile: "", email: "", website: "",
    street: "", city: "", state: "", zip: "", country: "",
  });
  const [emailData, setEmailData] = useState<EmailData>({ address: "", subject: "", body: "" });
  const [phoneNum, setPhoneNum] = useState("");
  const [sms, setSms] = useState<SmsData>({ phone: "", message: "" });
  const [whatsapp, setWhatsapp] = useState<WhatsAppData>({ phone: "", message: "" });
  const [location, setLocation] = useState<LocationData>({ latitude: "", longitude: "", query: "" });
  const [event, setEvent] = useState<EventData>({
    title: "", location: "", startDate: "", startTime: "",
    endDate: "", endTime: "", description: "",
  });
  const [socialPlatform, setSocialPlatform] = useState(0);
  const [socialHandle, setSocialHandle] = useState("");

  // Customization
  const [fgColor, setFgColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [transparentBg, setTransparentBg] = useState(false);
  const [dotStyle, setDotStyle] = useState<DotStyle>("square");
  const [cornerSquareStyle, setCornerSquareStyle] = useState<CornerSquareStyle>("square");
  const [cornerDotStyle, setCornerDotStyle] = useState<CornerDotStyle>("square");
  const [ecLevel, setEcLevel] = useState<ECLevel>("M");
  const [qrSize, setQrSize] = useState(300);

  // Logo
  const [logoFile, setLogoFile] = useState<string | null>(null);
  const [logoSize, setLogoSize] = useState(0.2);
  const [logoMargin, setLogoMargin] = useState(5);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // UI
  const [copied, setCopied] = useState(false);

  // QR Code library
  type QRCodeStylingClass = typeof import("qr-code-styling").default;
  const qrContainerRef = useRef<HTMLDivElement>(null);
  const qrInstanceRef = useRef<InstanceType<QRCodeStylingClass> | null>(null);
  const QRStylingRef = useRef<QRCodeStylingClass | null>(null);
  const [libLoaded, setLibLoaded] = useState(false);

  /* ── Payload ── */
  const payload = useMemo(
    () =>
      generatePayload(contentType, {
        url, text, wifi, vcard, email: emailData, phone: phoneNum,
        sms, whatsapp, location, event, socialPlatform, socialHandle,
      }),
    [contentType, url, text, wifi, vcard, emailData, phoneNum, sms, whatsapp, location, event, socialPlatform, socialHandle]
  );

  const validationError = useMemo(
    () => (payload ? validatePayload(contentType, payload) : "Please enter content to generate a QR code."),
    [contentType, payload]
  );

  const isValid = !validationError && payload.length > 0;

  /* ── Contrast check ── */
  const contrastWarning = useMemo(() => {
    if (transparentBg) return false;
    const hexToRgb = (hex: string) => {
      const h = hex.replace("#", "");
      return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    };
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((c) => {
        c /= 255;
        return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    try {
      const fgRgb = hexToRgb(fgColor);
      const bgRgb = hexToRgb(bgColor);
      const l1 = Math.max(luminance(fgRgb), luminance(bgRgb));
      const l2 = Math.min(luminance(fgRgb), luminance(bgRgb));
      const ratio = (l1 + 0.05) / (l2 + 0.05);
      return ratio < 3;
    } catch {
      return false;
    }
  }, [fgColor, bgColor, transparentBg]);

  /* ── QR options ── */
  const qrOptions = useMemo(() => ({
    width: qrSize,
    height: qrSize,
    data: isValid ? payload : "https://www.byteverse.fyi",
    margin: 10,
    qrOptions: {
      errorCorrectionLevel: ecLevel,
    },
    dotsOptions: {
      type: dotStyle,
      color: fgColor,
    },
    cornersSquareOptions: {
      type: cornerSquareStyle,
      color: fgColor,
    },
    cornersDotOptions: {
      type: cornerDotStyle,
      color: fgColor,
    },
    backgroundOptions: {
      color: transparentBg ? "transparent" : bgColor,
    },
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: logoSize,
      margin: logoMargin,
      crossOrigin: "anonymous",
    },
    ...(logoFile ? { image: logoFile } : {}),
  }), [payload, isValid, fgColor, bgColor, transparentBg, dotStyle, cornerSquareStyle, cornerDotStyle, ecLevel, qrSize, logoFile, logoSize, logoMargin]);

  /* ── Load library ── */
  useEffect(() => {
    let cancelled = false;
    import("qr-code-styling").then((mod) => {
      if (cancelled) return;
      QRStylingRef.current = mod.default;
      setLibLoaded(true);
    });
    return () => { cancelled = true; };
  }, []);

  /* ── Create QR instance ── */
  useEffect(() => {
    if (!libLoaded || !qrContainerRef.current || !QRStylingRef.current) return;
    const QRCodeStyling = QRStylingRef.current;
    qrInstanceRef.current = new QRCodeStyling(qrOptions);
    qrContainerRef.current.innerHTML = "";
    qrInstanceRef.current.append(qrContainerRef.current);
  }, [libLoaded]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ── Update QR code ── */
  useEffect(() => {
    if (!qrInstanceRef.current) return;
    qrInstanceRef.current.update(qrOptions);
  }, [qrOptions]);

  /* ── Logo upload ── */
  const handleLogoUpload = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file (PNG, JPG, SVG, or WebP).");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      alert("Logo file size must be under 2 MB.");
      return;
    }
    const url = URL.createObjectURL(file);
    setLogoFile(url);
    if (ecLevel === "L" || ecLevel === "M") setEcLevel("Q");
  }, [ecLevel]);

  const removeLogo = useCallback(() => {
    if (logoFile) URL.revokeObjectURL(logoFile);
    setLogoFile(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
  }, [logoFile]);

  /* ── Downloads ── */
  const handleDownload = useCallback(async (format: string) => {
    if (!qrInstanceRef.current || !isValid) return;
    const ext = format as "png" | "svg" | "jpeg" | "webp";
    qrInstanceRef.current.download({
      name: `qr-code-${contentType}`,
      extension: ext,
    });
  }, [isValid, contentType]);

  /* ── Copy ── */
  const handleCopy = useCallback(async () => {
    if (!qrInstanceRef.current || !isValid) return;
    try {
      const raw = await qrInstanceRef.current.getRawData("png");
      if (raw) {
        const pngBlob = raw instanceof Blob ? raw : new Blob([new Uint8Array(raw)], { type: "image/png" });
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": pngBlob }),
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // Clipboard API not available
    }
  }, [isValid]);

  /* ── Reset ── */
  const handleReset = useCallback(() => {
    setContentType("url");
    setUrl("https://www.byteverse.fyi");
    setText(""); setPhoneNum("");
    setWifi({ ssid: "", password: "", encryption: "WPA", hidden: false });
    setVcard({ firstName: "", lastName: "", organization: "", title: "", phone: "", mobile: "", email: "", website: "", street: "", city: "", state: "", zip: "", country: "" });
    setEmailData({ address: "", subject: "", body: "" });
    setSms({ phone: "", message: "" });
    setWhatsapp({ phone: "", message: "" });
    setLocation({ latitude: "", longitude: "", query: "" });
    setEvent({ title: "", location: "", startDate: "", startTime: "", endDate: "", endTime: "", description: "" });
    setSocialPlatform(0); setSocialHandle("");
    setFgColor("#000000"); setBgColor("#ffffff"); setTransparentBg(false);
    setDotStyle("square"); setCornerSquareStyle("square"); setCornerDotStyle("square");
    setEcLevel("M"); setQrSize(300);
    removeLogo();
  }, [removeLogo]);

  /* ── Design preset ── */
  const applyDesignPreset = useCallback((preset: typeof DESIGN_PRESETS[0]) => {
    setDotStyle(preset.dotStyle);
    setCornerSquareStyle(preset.cornerSquareStyle);
    setCornerDotStyle(preset.cornerDotStyle);
    setFgColor(preset.fg);
    setBgColor(preset.bg);
  }, []);

  /* ── Input helpers ── */
  const inputCls = "w-full px-3.5 py-2.5 rounded-lg border border-border bg-muted/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 transition-colors placeholder:text-muted-foreground/60";
  const labelCls = "block text-xs font-medium text-muted-foreground mb-1.5";
  const selectCls = "w-full px-3.5 py-2.5 rounded-lg border border-border bg-muted/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 appearance-none cursor-pointer";

  /* ════════════════════════════════════════
     Content Forms
     ════════════════════════════════════════ */

  function renderContentForm() {
    switch (contentType) {
      case "url":
        return (
          <div>
            <label className={labelCls}>Website URL</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className={inputCls}
            />
          </div>
        );

      case "text":
        return (
          <div>
            <label className={labelCls}>Text Content</label>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Enter any text, message, or note..."
              className={`${inputCls} h-28 resize-none`}
              maxLength={2953}
            />
            <p className="text-[11px] text-muted-foreground mt-1">{text.length.toLocaleString()} / 2,953 characters</p>
          </div>
        );

      case "wifi":
        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Network Name (SSID)</label>
              <input value={wifi.ssid} onChange={(e) => setWifi({ ...wifi, ssid: e.target.value })} placeholder="My WiFi Network" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Security Type</label>
              <select value={wifi.encryption} onChange={(e) => setWifi({ ...wifi, encryption: e.target.value as WifiData["encryption"] })} className={selectCls}>
                <option value="WPA">WPA / WPA2 / WPA3</option>
                <option value="WEP">WEP</option>
                <option value="nopass">None (Open Network)</option>
              </select>
            </div>
            {wifi.encryption !== "nopass" && (
              <div>
                <label className={labelCls}>Password</label>
                <input type="text" value={wifi.password} onChange={(e) => setWifi({ ...wifi, password: e.target.value })} placeholder="WiFi password" className={inputCls} />
              </div>
            )}
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input type="checkbox" checked={wifi.hidden} onChange={(e) => setWifi({ ...wifi, hidden: e.target.checked })} className="accent-primary w-4 h-4 rounded" />
              Hidden network
            </label>
          </div>
        );

      case "vcard":
        return (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>First Name</label>
                <input value={vcard.firstName} onChange={(e) => setVcard({ ...vcard, firstName: e.target.value })} placeholder="John" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Last Name</label>
                <input value={vcard.lastName} onChange={(e) => setVcard({ ...vcard, lastName: e.target.value })} placeholder="Doe" className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Organization</label>
                <input value={vcard.organization} onChange={(e) => setVcard({ ...vcard, organization: e.target.value })} placeholder="Company" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Job Title</label>
                <input value={vcard.title} onChange={(e) => setVcard({ ...vcard, title: e.target.value })} placeholder="Developer" className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Phone</label>
                <input type="tel" value={vcard.phone} onChange={(e) => setVcard({ ...vcard, phone: e.target.value })} placeholder="+1 234 567 890" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Mobile</label>
                <input type="tel" value={vcard.mobile} onChange={(e) => setVcard({ ...vcard, mobile: e.target.value })} placeholder="+1 234 567 890" className={inputCls} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input type="email" value={vcard.email} onChange={(e) => setVcard({ ...vcard, email: e.target.value })} placeholder="john@example.com" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Website</label>
              <input type="url" value={vcard.website} onChange={(e) => setVcard({ ...vcard, website: e.target.value })} placeholder="https://example.com" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Street Address</label>
              <input value={vcard.street} onChange={(e) => setVcard({ ...vcard, street: e.target.value })} placeholder="123 Main St" className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>City</label>
                <input value={vcard.city} onChange={(e) => setVcard({ ...vcard, city: e.target.value })} placeholder="New York" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>State / Province</label>
                <input value={vcard.state} onChange={(e) => setVcard({ ...vcard, state: e.target.value })} placeholder="NY" className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>ZIP / Postal Code</label>
                <input value={vcard.zip} onChange={(e) => setVcard({ ...vcard, zip: e.target.value })} placeholder="10001" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Country</label>
                <input value={vcard.country} onChange={(e) => setVcard({ ...vcard, country: e.target.value })} placeholder="United States" className={inputCls} />
              </div>
            </div>
          </div>
        );

      case "email":
        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Email Address</label>
              <input type="email" value={emailData.address} onChange={(e) => setEmailData({ ...emailData, address: e.target.value })} placeholder="name@example.com" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Subject (optional)</label>
              <input value={emailData.subject} onChange={(e) => setEmailData({ ...emailData, subject: e.target.value })} placeholder="Hello from ByteVerse" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Message (optional)</label>
              <textarea value={emailData.body} onChange={(e) => setEmailData({ ...emailData, body: e.target.value })} placeholder="Hi, I wanted to reach out about..." className={`${inputCls} h-20 resize-none`} />
            </div>
          </div>
        );

      case "phone":
        return (
          <div>
            <label className={labelCls}>Phone Number</label>
            <input type="tel" value={phoneNum} onChange={(e) => setPhoneNum(e.target.value)} placeholder="+1 234 567 8900" className={inputCls} />
            <p className="text-[11px] text-muted-foreground mt-1">Include the country code for international numbers.</p>
          </div>
        );

      case "sms":
        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Phone Number</label>
              <input type="tel" value={sms.phone} onChange={(e) => setSms({ ...sms, phone: e.target.value })} placeholder="+1 234 567 8900" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Message (optional)</label>
              <textarea value={sms.message} onChange={(e) => setSms({ ...sms, message: e.target.value })} placeholder="Pre-filled message..." className={`${inputCls} h-20 resize-none`} />
            </div>
          </div>
        );

      case "whatsapp":
        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Phone Number (with country code)</label>
              <input type="tel" value={whatsapp.phone} onChange={(e) => setWhatsapp({ ...whatsapp, phone: e.target.value })} placeholder="+1 234 567 8900" className={inputCls} />
              <p className="text-[11px] text-muted-foreground mt-1">Include the country code without + or leading zeros for the country code.</p>
            </div>
            <div>
              <label className={labelCls}>Pre-filled Message (optional)</label>
              <textarea value={whatsapp.message} onChange={(e) => setWhatsapp({ ...whatsapp, message: e.target.value })} placeholder="Hi! I found your business on..." className={`${inputCls} h-20 resize-none`} />
            </div>
          </div>
        );

      case "location":
        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Search Query (simplest option)</label>
              <input value={location.query} onChange={(e) => setLocation({ ...location, query: e.target.value })} placeholder="1600 Amphitheatre Parkway, Mountain View" className={inputCls} />
            </div>
            <div className="text-xs text-center text-muted-foreground">— or use exact coordinates —</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Latitude</label>
                <input type="number" step="any" min="-90" max="90" value={location.latitude} onChange={(e) => setLocation({ ...location, latitude: e.target.value })} placeholder="37.4220" className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Longitude</label>
                <input type="number" step="any" min="-180" max="180" value={location.longitude} onChange={(e) => setLocation({ ...location, longitude: e.target.value })} placeholder="-122.0841" className={inputCls} />
              </div>
            </div>
          </div>
        );

      case "event":
        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Event Title</label>
              <input value={event.title} onChange={(e) => setEvent({ ...event, title: e.target.value })} placeholder="Team Meeting" className={inputCls} />
            </div>
            <div>
              <label className={labelCls}>Location (optional)</label>
              <input value={event.location} onChange={(e) => setEvent({ ...event, location: e.target.value })} placeholder="Conference Room A" className={inputCls} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Start Date</label>
                <input type="date" value={event.startDate} onChange={(e) => setEvent({ ...event, startDate: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Start Time</label>
                <input type="time" value={event.startTime} onChange={(e) => setEvent({ ...event, startTime: e.target.value })} className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>End Date</label>
                <input type="date" value={event.endDate} onChange={(e) => setEvent({ ...event, endDate: e.target.value })} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>End Time</label>
                <input type="time" value={event.endTime} onChange={(e) => setEvent({ ...event, endTime: e.target.value })} className={inputCls} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Description (optional)</label>
              <textarea value={event.description} onChange={(e) => setEvent({ ...event, description: e.target.value })} placeholder="Agenda, notes, or details..." className={`${inputCls} h-20 resize-none`} />
            </div>
          </div>
        );

      case "social":
        return (
          <div className="space-y-3">
            <div>
              <label className={labelCls}>Platform</label>
              <select value={socialPlatform} onChange={(e) => { setSocialPlatform(Number(e.target.value)); setSocialHandle(""); }} className={selectCls}>
                {SOCIAL_PLATFORMS.map((p, i) => (
                  <option key={p.label} value={i}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>
                {SOCIAL_PLATFORMS[socialPlatform].prefix ? "Username / Handle" : "Profile URL"}
              </label>
              <div className="flex">
                {SOCIAL_PLATFORMS[socialPlatform].prefix && (
                  <span className="inline-flex items-center px-3 text-xs text-muted-foreground bg-muted border border-r-0 border-border rounded-l-lg whitespace-nowrap">
                    {SOCIAL_PLATFORMS[socialPlatform].prefix}
                  </span>
                )}
                <input
                  value={socialHandle}
                  onChange={(e) => setSocialHandle(e.target.value)}
                  placeholder={SOCIAL_PLATFORMS[socialPlatform].placeholder}
                  className={`${inputCls} ${SOCIAL_PLATFORMS[socialPlatform].prefix ? "rounded-l-none" : ""}`}
                />
              </div>
            </div>
          </div>
        );
    }
  }

  /* ════════════════════════════════════════
     Render
     ════════════════════════════════════════ */

  return (
    <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8">
      {/* ── Left Panel: Configuration ── */}
      <div className="lg:col-span-3 space-y-5">
        {/* Content Type Selector */}
        <div>
          <label className="block text-sm font-semibold mb-3">Content Type</label>
          <div className="flex flex-wrap gap-1.5">
            {CONTENT_TYPES.map((ct) => {
              const Icon = ct.icon;
              return (
                <button
                  key={ct.id}
                  onClick={() => setContentType(ct.id)}
                  title={ct.description}
                  className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-all duration-150 ${
                    contentType === ct.id
                      ? "border-primary bg-primary/10 text-primary shadow-sm shadow-primary/10"
                      : "border-border hover:border-primary/40 hover:bg-muted/50"
                  }`}
                >
                  <Icon size={13} />
                  {ct.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Form */}
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="flex items-center gap-2 mb-4">
            {(() => { const Icon = CONTENT_TYPES.find(c => c.id === contentType)!.icon; return <Icon size={15} className="text-primary" />; })()}
            <span className="text-sm font-semibold">
              {CONTENT_TYPES.find(c => c.id === contentType)!.label} Details
            </span>
          </div>
          {renderContentForm()}
          {validationError && isValid === false && payload.length > 0 && (
            <div className="mt-3 flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              {validationError}
            </div>
          )}
        </div>

        {/* Design Presets */}
        <Section title="Quick Design Presets" icon={Sparkles} defaultOpen>
          <div className="flex flex-wrap gap-2">
            {DESIGN_PRESETS.map((preset) => (
              <button
                key={preset.label}
                onClick={() => applyDesignPreset(preset)}
                className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                  dotStyle === preset.dotStyle && fgColor === preset.fg
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <span
                  className="w-3.5 h-3.5 rounded-full border border-border/60"
                  style={{ background: `linear-gradient(135deg, ${preset.fg} 50%, ${preset.bg} 50%)` }}
                />
                {preset.label}
              </button>
            ))}
          </div>
        </Section>

        {/* Colors */}
        <Section title="Colors" icon={Palette} defaultOpen>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {COLOR_PRESETS.map((cp) => (
              <button
                key={cp.label}
                onClick={() => { setFgColor(cp.fg); setBgColor(cp.bg); setTransparentBg(false); }}
                title={cp.label}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors ${
                  fgColor === cp.fg && bgColor === cp.bg && !transparentBg
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border hover:border-primary/40"
                }`}
              >
                <span className="w-3 h-3 rounded-full border border-border/50" style={{ background: `linear-gradient(135deg, ${cp.fg} 50%, ${cp.bg} 50%)` }} />
                {cp.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Foreground</label>
              <div className="flex items-center gap-2">
                <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer border-0 p-0" title="Pick foreground color" />
                <input type="text" value={fgColor} onChange={(e) => setFgColor(e.target.value)} placeholder="#000000" className="flex-1 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-border bg-muted/40 uppercase" title="Foreground hex" />
              </div>
            </div>
            <div>
              <label className={labelCls}>Background</label>
              <div className="flex items-center gap-2">
                <input type="color" value={bgColor} onChange={(e) => { setBgColor(e.target.value); setTransparentBg(false); }} className="w-8 h-8 rounded cursor-pointer border-0 p-0" title="Pick background color" disabled={transparentBg} />
                <input type="text" value={transparentBg ? "transparent" : bgColor} onChange={(e) => { setBgColor(e.target.value); setTransparentBg(false); }} placeholder="#ffffff" className="flex-1 px-2.5 py-1.5 text-xs font-mono rounded-lg border border-border bg-muted/40 uppercase" title="Background hex" disabled={transparentBg} />
              </div>
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs mt-3 cursor-pointer">
            <input type="checkbox" checked={transparentBg} onChange={(e) => setTransparentBg(e.target.checked)} className="accent-primary w-3.5 h-3.5 rounded" />
            Transparent background
          </label>
          {contrastWarning && (
            <div className="mt-3 flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 p-2.5 rounded-lg">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              Low contrast between foreground and background may reduce scan reliability. Consider using higher-contrast colors.
            </div>
          )}
        </Section>

        {/* Dot & Corner Style */}
        <Section title="Shape Style" icon={QrCode}>
          <div>
            <label className={labelCls}>Module Shape</label>
            <div className="flex flex-wrap gap-1.5">
              {DOT_STYLES.map((ds) => (
                <button key={ds.value} onClick={() => setDotStyle(ds.value)} className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${dotStyle === ds.value ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/40"}`}>
                  {ds.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={labelCls}>Finder Pattern (Outer)</label>
            <div className="flex flex-wrap gap-1.5">
              {CORNER_SQUARE_STYLES.map((cs) => (
                <button key={cs.value} onClick={() => setCornerSquareStyle(cs.value)} className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${cornerSquareStyle === cs.value ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/40"}`}>
                  {cs.label}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className={labelCls}>Finder Pattern (Inner)</label>
            <div className="flex flex-wrap gap-1.5">
              {CORNER_DOT_STYLES.map((cd) => (
                <button key={cd.value} onClick={() => setCornerDotStyle(cd.value)} className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${cornerDotStyle === cd.value ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/40"}`}>
                  {cd.label}
                </button>
              ))}
            </div>
          </div>
        </Section>

        {/* Logo */}
        <Section title="Logo / Image" icon={ImageIcon}>
          <input
            ref={logoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif"
            onChange={handleLogoUpload}
            className="hidden"
          />
          {!logoFile ? (
            <button
              onClick={() => logoInputRef.current?.click()}
              className="w-full flex flex-col items-center justify-center gap-2 py-6 border-2 border-dashed border-border rounded-xl text-sm text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"
            >
              <Upload size={20} />
              <span>Upload Logo</span>
              <span className="text-[11px]">PNG, JPG, SVG, or WebP — max 2 MB</span>
            </button>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                <img src={logoFile} alt="Logo preview" className="w-12 h-12 rounded-lg object-contain border border-border" />
                <div className="flex-1 text-sm font-medium">Logo uploaded</div>
                <button onClick={removeLogo} className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" title="Remove logo">
                  <X size={16} />
                </button>
              </div>
              <div>
                <label className={labelCls}>Logo Size: {Math.round(logoSize * 100)}%</label>
                <input type="range" min={0.1} max={0.4} step={0.02} value={logoSize} onChange={(e) => setLogoSize(Number(e.target.value))} className="w-full accent-primary" />
                <div className="flex justify-between text-[10px] text-muted-foreground"><span>10%</span><span>40%</span></div>
              </div>
              <div>
                <label className={labelCls}>Logo Margin: {logoMargin}px</label>
                <input type="range" min={0} max={20} step={1} value={logoMargin} onChange={(e) => setLogoMargin(Number(e.target.value))} className="w-full accent-primary" />
              </div>
              <div className="flex items-start gap-2 text-[11px] text-muted-foreground bg-muted/50 p-2.5 rounded-lg">
                <Info size={13} className="mt-0.5 shrink-0" />
                Adding a logo covers part of the QR code. Use error correction Q or H for best results. Always test the QR code after adding a logo.
              </div>
            </div>
          )}
        </Section>

        {/* Error Correction & Size */}
        <Section title="Error Correction & Size" icon={Shield}>
          <div>
            <label className={labelCls}>Error Correction Level</label>
            <div className="grid grid-cols-4 gap-2">
              {EC_LEVELS.map((ec) => (
                <button
                  key={ec.value}
                  onClick={() => setEcLevel(ec.value)}
                  className={`flex flex-col items-center py-2.5 text-xs rounded-lg border transition-colors ${
                    ecLevel === ec.value
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <span className="font-semibold">{ec.value}</span>
                  <span className="text-[10px] text-muted-foreground mt-0.5">{ec.recovery}</span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground mt-2">
              Higher error correction makes QR codes denser but more resilient to damage or partial obstruction.
              {logoFile && " Using Q or H is recommended when a logo is embedded."}
            </p>
          </div>
          <div>
            <label className={labelCls}>Output Size: {qrSize}px</label>
            <input type="range" min={150} max={1200} step={50} value={qrSize} onChange={(e) => setQrSize(Number(e.target.value))} className="w-full accent-primary" />
            <div className="flex justify-between text-[10px] text-muted-foreground"><span>150px</span><span>1200px</span></div>
          </div>
        </Section>
      </div>

      {/* ── Right Panel: Preview & Export ── */}
      <div className="lg:col-span-2 space-y-5">
        <div className="lg:sticky lg:top-6 space-y-5">
          {/* Preview */}
          <div className="rounded-2xl border border-border bg-card p-5 flex flex-col items-center">
            <div className="mb-4 flex items-center gap-2 text-sm font-semibold w-full">
              <QrCode size={16} className="text-primary" />
              Live Preview
              {isValid && (
                <span className="ml-auto text-[10px] font-normal text-muted-foreground px-2 py-0.5 rounded-full bg-muted">
                  {contentType.toUpperCase()} · EC-{ecLevel}
                </span>
              )}
            </div>
            <div
              ref={qrContainerRef}
              className="flex items-center justify-center rounded-xl overflow-hidden"
              style={{
                minHeight: 200,
                maxWidth: "100%",
                background: transparentBg
                  ? "repeating-conic-gradient(#e5e7eb 0% 25%, transparent 0% 50%) 0 0 / 16px 16px"
                  : undefined,
              }}
            >
              {!libLoaded && (
                <div className="w-48 h-48 flex items-center justify-center text-muted-foreground text-sm">
                  Loading...
                </div>
              )}
            </div>
            {!isValid && libLoaded && (
              <p className="mt-3 text-xs text-muted-foreground text-center">
                Enter content above to generate your QR code.
              </p>
            )}
          </div>

          {/* Export Buttons */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => handleDownload("png")}
                disabled={!isValid || !libLoaded}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Download size={15} /> PNG
              </button>
              <button
                onClick={() => handleDownload("svg")}
                disabled={!isValid || !libLoaded}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Download size={15} /> SVG
              </button>
              <button
                onClick={() => handleDownload("jpeg")}
                disabled={!isValid || !libLoaded}
                className="flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-xl text-sm font-medium hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Download size={14} /> JPEG
              </button>
              <button
                onClick={() => handleDownload("webp")}
                disabled={!isValid || !libLoaded}
                className="flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-xl text-sm font-medium hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Download size={14} /> WebP
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={handleCopy}
                disabled={!isValid || !libLoaded}
                className="flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-xl text-sm font-medium hover:bg-muted transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {copied ? <Check size={14} className="text-green-500" /> : <Copy size={14} />}
                {copied ? "Copied!" : "Copy"}
              </button>
              <button
                onClick={handleReset}
                className="flex items-center justify-center gap-2 px-4 py-2.5 border border-border rounded-xl text-sm font-medium hover:bg-muted transition-colors"
              >
                <RefreshCw size={14} />
                Reset
              </button>
            </div>
          </div>

          {/* Privacy Notice */}
          <div className="rounded-xl bg-muted/50 border border-border p-4 text-xs text-muted-foreground space-y-1.5">
            <div className="flex items-center gap-2 text-foreground font-semibold text-sm mb-2">
              <Shield size={14} className="text-primary" />
              Your Privacy
            </div>
            <p>Your QR code is generated entirely in your browser. No data is uploaded to any server. Logos are processed locally and never leave your device.</p>
          </div>

          {/* Quick Tips */}
          <div className="rounded-xl bg-muted/50 border border-border p-4 text-xs text-muted-foreground space-y-1.5">
            <p className="font-semibold text-foreground text-sm mb-2">Quick Tips</p>
            <p>• Dark foreground on light background scans best.</p>
            <p>• Use error correction H if adding a logo.</p>
            <p>• SVG is ideal for print — it scales without pixelation.</p>
            <p>• Test your QR code with a phone before printing.</p>
            <p>• Keep URLs short for simpler, easier-to-scan codes.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
