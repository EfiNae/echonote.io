
import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { useSidebar } from "./sidebar-context";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface Links {
  label: string;
  href: string;
  icon: React.ReactNode;
}

export const SidebarLink = ({
  link,
  className,
  isActive,
  ...props
}: {
  link: Links;
  className?: string;
  isActive?: boolean;
}) => {
  const { open, animate } = useSidebar();

  const linkContent = (
    <Link
      to={link.href}
      className={cn(
        "flex items-center justify-start gap-2 group/sidebar py-2 px-2 rounded-md",
        isActive ? "bg-indigo-50 text-indigo-600" : "hover:bg-gray-100",
        !open ? "justify-center" : "",
        className
      )}
      {...props}
    >
      <div className={`${isActive ? "text-indigo-600" : "text-neutral-700"}`}>
        {link.icon}
      </div>
      {open && (
        <motion.span
          animate={{
            display: animate ? (open ? "inline-block" : "none") : "inline-block",
            opacity: animate ? (open ? 1 : 0) : 1,
          }}
          className={cn(
            "text-sm group-hover/sidebar:translate-x-1 transition duration-150 whitespace-pre inline-block !p-0 !m-0",
            isActive ? "text-indigo-600 font-medium" : "text-neutral-700"
          )}
        >
          {link.label}
        </motion.span>
      )}
    </Link>
  );

  // When sidebar is collapsed, wrap link in tooltip
  if (!open) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {linkContent}
        </TooltipTrigger>
        <TooltipContent side="right">
          {link.label}
        </TooltipContent>
      </Tooltip>
    );
  }

  return linkContent;
};
