import {
  Activity as ActivityIcon,
  LayoutDashboard,
  CheckSquare,
  NotebookPen,
  CalendarDays,
  Bot,
  Wrench,
  Settings,
} from "lucide-react";
import { ROUTES } from "./routes.js";

const ICONS = {
  Overview: LayoutDashboard,
  Tasks: CheckSquare,
  Notes: NotebookPen,
  Calendar: CalendarDays,
  Activity: ActivityIcon,
  "AI Assistant": Bot,
  "Quick Tools": Wrench,
  Settings,
};

// Route table + icons, as the sidebar needs it.
export const NAV_ITEMS = ROUTES.map((route) => ({ ...route, icon: ICONS[route.id] }));
