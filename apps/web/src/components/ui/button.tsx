import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2593F] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary: "bg-[#C2593F] text-white hover:bg-[#A74730]",
        secondary:
          "bg-[#F3EFE6] text-[#1A1918] border border-[#E5DEC9] hover:bg-[#EAE3D3]",
        outline:
          "border border-[#D8D0BE] bg-[#FFFDF9] text-[#1A1918] hover:bg-[#F3EFE6]",
        ghost: "text-[#5E5A54] hover:text-[#1A1918] hover:bg-[#F3EFE6]",
        danger: "bg-[#9E2A2B] text-white hover:bg-[#7F2021]",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        md: "h-10 px-4",
        lg: "h-11 px-6 text-base",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  ),
);
Button.displayName = "Button";
