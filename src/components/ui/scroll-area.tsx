
import * as React from "react"
import * as ScrollAreaPrimitive from "@radix-ui/react-scroll-area"

import { cn } from "@/lib/utils"

const ScrollArea = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Root> & {
    type?: 'auto' | 'always' | 'scroll' | 'hover',
    onScroll?: React.UIEventHandler<HTMLDivElement>
  }
>(({ className, children, type = 'auto', onScroll, ...props }, ref) => {
  // Debounce the scroll handler to prevent excessive callbacks
  const handleScroll = React.useCallback((e: React.UIEvent<HTMLDivElement>) => {
    if (onScroll) {
      // Store the last scroll position as a number in the dataset
      const lastScrollTop = e.currentTarget.dataset.lastScrollTop 
        ? parseFloat(e.currentTarget.dataset.lastScrollTop) 
        : 0;
        
      // Only trigger the scroll handler if we've actually scrolled
      if (e.currentTarget.scrollTop !== lastScrollTop) {
        e.currentTarget.dataset.lastScrollTop = e.currentTarget.scrollTop.toString();
        onScroll(e);
      }
    }
  }, [onScroll]);

  return (
    <ScrollAreaPrimitive.Root
      ref={ref}
      className={cn("relative overflow-hidden", className)}
      {...props}
    >
      <ScrollAreaPrimitive.Viewport 
        className="h-full w-full rounded-[inherit] dark:bg-gray-900"
        onScroll={handleScroll}
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      <ScrollBar />
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
});

ScrollArea.displayName = ScrollAreaPrimitive.Root.displayName

const ScrollBar = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>,
  React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>
>(({ className, orientation = "vertical", ...props }, ref) => (
  <ScrollAreaPrimitive.ScrollAreaScrollbar
    ref={ref}
    orientation={orientation}
    className={cn(
      "flex touch-none select-none transition-colors",
      orientation === "vertical" &&
        "h-full w-2.5 border-l border-l-transparent p-[1px]",
      orientation === "horizontal" &&
        "h-2.5 flex-col border-t border-t-transparent p-[1px]",
      className
    )}
    {...props}
  >
    <ScrollAreaPrimitive.ScrollAreaThumb className="relative flex-1 rounded-full bg-border dark:bg-gray-700" />
  </ScrollAreaPrimitive.ScrollAreaScrollbar>
))
ScrollBar.displayName = ScrollAreaPrimitive.ScrollAreaScrollbar.displayName

export { ScrollArea, ScrollBar }
