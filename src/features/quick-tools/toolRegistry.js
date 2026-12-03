import {
  Calculator as CalculatorIcon, Timer, StickyNote, Network, ArrowLeftRight, Palette, Braces, KeyRound,
} from "lucide-react";
import Calculator from "./tools/Calculator";
import FocusTimer from "./tools/FocusTimer";

export const CATEGORIES = ["Productivity", "Network", "Developer", "Converter", "Security Utilities"];

// ready: false means the tool is planned but not built. Those cards are shown disabled and cannot be opened.
export const TOOLS = [
  { id: "calculator", name: "Calculator", category: "Productivity", icon: CalculatorIcon, ready: true, component: Calculator,
    description: "Standard and scientific calculator with history and keyboard input.",
    keywords: ["math", "scientific", "calculate"] },
  { id: "focus-timer", name: "Focus Timer", category: "Productivity", icon: Timer, ready: true, component: FocusTimer,
    description: "Pomodoro, stopwatch and countdown that keeps time across pages.",
    keywords: ["pomodoro", "stopwatch", "countdown", "timer", "focus"] },
  { id: "quick-notes", name: "Quick Notes", category: "Productivity", icon: StickyNote, ready: false,
    description: "Temporary scratch notes with auto-save.", keywords: ["notes", "scratch"] },
  { id: "network-toolkit", name: "Network Toolkit", category: "Network", icon: Network, ready: false,
    description: "IPv4 subnet calculator, CIDR, masks and MAC formatter.", keywords: ["ip", "subnet", "cidr", "mac"] },
  { id: "developer-tools", name: "Developer Tools", category: "Developer", icon: Braces, ready: false,
    description: "JSON, Base64, URL encoding and text case tools.", keywords: ["json", "base64", "url", "encode"] },
  { id: "color-picker", name: "Color Picker", category: "Developer", icon: Palette, ready: false,
    description: "HEX, RGB and HSL colors with saved palettes.", keywords: ["hex", "rgb", "hsl", "palette"] },
  { id: "unit-converter", name: "Unit Converter", category: "Converter", icon: ArrowLeftRight, ready: false,
    description: "Length, weight, temperature, speed, storage and bandwidth.", keywords: ["convert", "units"] },
  { id: "password-generator", name: "Password Generator", category: "Security Utilities", icon: KeyRound, ready: false,
    description: "Random passwords using the browser's secure generator.", keywords: ["password", "random", "security"] },
];
