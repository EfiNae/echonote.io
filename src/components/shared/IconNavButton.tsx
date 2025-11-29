import React from 'react';
import { Link } from 'react-router-dom';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useIsMobile } from '@/hooks/use-mobile';

interface IconNavButtonProps {
  icon: React.ReactNode;
  label: string;
  href: string;
  isActive: boolean;
}

export const IconNavButton: React.FC<IconNavButtonProps> = ({
  icon,
  label,
  href,
  isActive,
}) => {
  const isMobile = useIsMobile();

  const button = (
    <Link
      to={href}
      className={`relative flex items-center justify-center h-10 w-10 rounded-lg transition-all duration-300 ${
        isActive
          ? 'bg-gradient-to-br from-primary/10 via-primary/5 to-primary/10 text-primary'
          : 'hover:bg-surface text-foreground'
      }`}
    >
      {/* Gradient glow on hover */}
      <div className={`absolute -inset-0.5 rounded-lg opacity-0 hover:opacity-100 blur-sm transition-all duration-300 ${
        isActive
          ? 'bg-gradient-to-r from-primary/30 via-primary/40 to-primary/30'
          : 'bg-gradient-to-r from-primary/20 via-primary/25 to-primary/20'
      }`} />

      {/* Accent indicator for active state */}
      {isActive && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 rounded-r-full bg-gradient-to-b from-primary/80 to-primary" />
      )}

      {/* Icon */}
      <div className="relative z-10">
        {icon}
      </div>
    </Link>
  );

  // Don't show tooltip on mobile
  if (isMobile) {
    return button;
  }

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          {button}
        </TooltipTrigger>
        <TooltipContent side="right" className="font-medium">
          <p>{label}</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
