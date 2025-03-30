
import { 
  Sidebar, 
  SidebarBody, 
  DesktopSidebar, 
  MobileSidebar 
} from "./sidebar-components";
import { SidebarProvider, useSidebar } from "./sidebar-context";
import { Logo, LogoIcon } from "./sidebar-logo";
import { SidebarLink } from "./sidebar-link";

// Re-export from sidebar.tsx
import {
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger
} from "../sidebar";

export {
  // Components from sidebar-components.tsx
  Sidebar,
  SidebarBody,
  DesktopSidebar,
  MobileSidebar,
  
  // Context from sidebar-context.tsx
  SidebarProvider,
  useSidebar,
  
  // Components from sidebar-logo.tsx
  Logo,
  LogoIcon,
  
  // Component from sidebar-link.tsx
  SidebarLink,
  
  // Components from main sidebar.tsx
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger
};
