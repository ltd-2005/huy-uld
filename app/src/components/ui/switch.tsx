"use client"

import * as React from "react"
import * as SwitchPrimitives from "@radix-ui/react-switch"

import { cn } from "@/lib/utils"

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitives.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitives.Root>
>(({ className, ...props }, ref) => (
  <SwitchPrimitives.Root
    className={cn(
      "peer relative inline-flex h-[22px] w-[38px] shrink-0 cursor-pointer items-center rounded-full disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:bg-acc data-[state=unchecked]:bg-line-strong",
      className
    )}
    {...props}
    ref={ref}
  >
    <SwitchPrimitives.Thumb
      className={cn(
        "pointer-events-none absolute left-[3px] top-[3px] block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-[250ms] ease-[cubic-bezier(0.65,0,0.35,1)] data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0"
      )}
    />
  </SwitchPrimitives.Root>
))
Switch.displayName = SwitchPrimitives.Root.displayName

export { Switch }
