import { ShieldCheck } from "lucide-react";
import {
  LayoutDashboard, ListTodo, BookOpenText, CalendarDays, ChartNoAxesCombined,
  Network, Workflow, FileCode2, Braces, Activity, Bot, Zap, Command,
  Wrench, History, PlugZap, Settings,
} from "lucide-react";
import { ROUTES } from "./routes.js";

const ICONS = {
  "Overview": LayoutDashboard,
  "Tasks": ListTodo,
  "Notes": BookOpenText,
  "Calendar": CalendarDays,
  "Analytics": ChartNoAxesCombined,
  "Network Toolkit": Network,
  "Network Topology": Workflow,
  "Configuration Library": FileCode2,
  "Developer Tools": Braces,
  "Network Monitor": Activity,
  "Security Posture": ShieldCheck,
  "AI Assistant": Bot,
  "Automation Center": Zap,
  "Command Palette": Command,
  "Quick Tools": Wrench,
  "Activity": History,
  "Integrations": PlugZap,
  "Settings": Settings,
};
export const NAV_ITEMS = ROUTES.map(route => ({ ...route, icon: ICONS[route.id] || Workflow }));
