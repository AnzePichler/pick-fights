"use client";

import * as React from "react";
import * as SwitchPrimitive from "@radix-ui/react-switch";

function Switch({ className = "", ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return <SwitchPrimitive.Root data-slot="switch" className={`pf-switch ${className}`} {...props}>
    <SwitchPrimitive.Thumb data-slot="switch-thumb" className="pf-switch-thumb" />
  </SwitchPrimitive.Root>;
}

export { Switch };
