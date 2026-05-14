import {
  Lightbulb, Thermometer, Camera, Lock, Tv, Music, Activity,
  Home, Sofa, Bed, UtensilsCrossed, Bath, Sparkles, Sun, Moon,
  Film, Coffee, DoorOpen, Power, Plus, LogOut, LayoutDashboard,
  Boxes, Users, Settings, ChevronRight, X, Trash2, Zap, Wifi,
  MapPin, Smartphone, Plug, Tag, Apple, Link2, Map as MapIcon,
} from "lucide-react";

export const DeviceIcon = {
  light: Lightbulb,
  thermostat: Thermometer,
  camera: Camera,
  lock: Lock,
  sensor: Activity,
  tv: Tv,
  speaker: Music,
  tuya_device: Zap,
  tapo_device: Plug,
  tile_tracker: Tag,
  apple_device: Smartphone,
};

export const RoomIconMap = {
  home: Home, sofa: Sofa, bed: Bed, utensils: UtensilsCrossed, bath: Bath,
};

export const SceneIconMap = {
  sparkles: Sparkles, sun: Sun, moon: Moon, film: Film, coffee: Coffee, door: DoorOpen, power: Power,
};

export const TYPE_LABEL = {
  light: "Beleuchtung",
  thermostat: "Thermostat",
  camera: "Kamera",
  lock: "Schloss",
  sensor: "Sensor",
  tv: "TV",
  speaker: "Lautsprecher",
  tuya_device: "Tuya",
  tapo_device: "Tapo",
  tile_tracker: "Tile",
  apple_device: "Apple-Gerät",
};

export const PROVIDER_META = {
  tuya: {
    label: "Tuya",
    icon: Zap,
    description: "Verbinde Smart Life / Tuya Geräte über die Tuya IoT Cloud API.",
    fields: [
      { key: "access_id",     label: "Access ID",     placeholder: "13xxxxxxxxxxx", type: "text" },
      { key: "access_secret", label: "Access Secret", placeholder: "••••••••",       type: "password" },
      { key: "region",        label: "Region (eu/us/cn/in)", placeholder: "eu",      type: "text" },
    ],
    help: "Account auf iot.tuya.com erstellen → Cloud Project anlegen → Access ID/Secret + Region kopieren.",
  },
  tapo: {
    label: "TP-Link Tapo",
    icon: Plug,
    description: "Steuere Tapo-Steckdosen / Lampen über dein TP-Link Konto (lokale IP nötig).",
    fields: [
      { key: "email",    label: "TP-Link E-Mail", placeholder: "deine@email.com",   type: "email" },
      { key: "password", label: "Passwort",       placeholder: "••••••••",          type: "password" },
      { key: "ip",       label: "Lokale IP des Geräts", placeholder: "192.168.1.42", type: "text" },
    ],
    help: "Da die offizielle Cloud-API für Tapo nicht öffentlich ist, brauchen wir die lokale IP eines Geräts pro Sync.",
  },
  tile: {
    label: "Tile Tracker",
    icon: Tag,
    description: "Sieh den Standort deiner Tile / Life360 Bluetooth-Tracker auf der Karte.",
    fields: [
      { key: "email",    label: "Tile / Life360 E-Mail", placeholder: "deine@email.com", type: "email" },
      { key: "password", label: "Passwort",              placeholder: "••••••••",        type: "password" },
    ],
    help: "Verwende dieselben Zugangsdaten wie in der Tile- oder Life360-App.",
  },
  icloud: {
    label: "Apple iCloud",
    icon: Apple,
    description: "Standorte deiner Apple-Geräte über die Wo-ist Funktion auf der Karte sehen.",
    fields: [
      { key: "email",    label: "Apple ID", placeholder: "name@icloud.com", type: "email" },
      { key: "password", label: "Passwort", placeholder: "••••••••",         type: "password" },
    ],
    help: "Beim ersten Sync wirst du nach einem 2FA-Code gefragt (kommt auf dein Apple-Gerät).",
  },
};

export {
  Plus, LogOut, LayoutDashboard, Boxes, Users, Settings, ChevronRight, X,
  Trash2, Zap, Wifi, Lightbulb, Thermometer, Camera, Lock, Tv, Music,
  Activity, Home, Sofa, Bed, UtensilsCrossed, Bath, Sparkles, MapPin,
  Smartphone, Plug, Tag, Apple, Link2, MapIcon,
};
