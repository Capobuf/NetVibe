import * as TogglePrimitive from "@radix-ui/react-toggle"
import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"

import { cn } from "@/lib/utils"

// The selected look follows the ARIA state: a TooltipTrigger around the toggle overwrites its data-state.
const toggleVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-md text-sm font-medium hover:bg-muted hover:text-muted-foreground disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [&_svg]:shrink-0 focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] outline-none transition-[color,box-shadow] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input bg-transparent shadow-xs hover:bg-accent hover:text-accent-foreground",
      },
      size: {
        default: "h-9 px-2 min-w-9",
        sm: "h-8 px-1.5 min-w-8",
        lg: "h-10 px-2.5 min-w-10",
      },
      tone: {
        // The option chosen among others, or a tool in use.
        strong:
          "[&:is([aria-pressed=true],[aria-checked=true])]:bg-primary [&:is([aria-pressed=true],[aria-checked=true])]:text-primary-foreground [&:is([aria-pressed=true],[aria-checked=true])]:hover:bg-primary/90 [&:is([aria-pressed=true],[aria-checked=true])]:hover:text-primary-foreground",
        // Switches that are normally on, such as view filters: calm when on, dimmed when off.
        quiet:
          "text-muted-foreground hover:text-accent-foreground [&:is([aria-pressed=true],[aria-checked=true])]:border-foreground/10 [&:is([aria-pressed=true],[aria-checked=true])]:bg-accent [&:is([aria-pressed=true],[aria-checked=true])]:text-accent-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
      tone: "strong",
    },
  }
)

function Toggle({
  className,
  variant,
  size,
  tone,
  ...props
}: React.ComponentProps<typeof TogglePrimitive.Root> &
  VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, tone, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
