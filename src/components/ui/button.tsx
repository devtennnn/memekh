import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap font-bold transition-all select-none disabled:pointer-events-none disabled:opacity-50 border-2 border-ink active:translate-x-0.5 active:translate-y-0.5 active:shadow-none cursor-pointer",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-fg shadow-pop hover:-translate-x-0.5 hover:-translate-y-0.5",
        accent: "bg-accent text-accent-fg shadow-pop hover:-translate-x-0.5 hover:-translate-y-0.5",
        coral: "bg-coral text-charcoal shadow-pop hover:-translate-x-0.5 hover:-translate-y-0.5",
        outline: "bg-card text-foreground shadow-pop-sm hover:bg-soft",
        ghost: "border-transparent bg-transparent hover:bg-soft",
        danger: "bg-coral text-charcoal shadow-pop-sm hover:brightness-95",
      },
      size: {
        sm: "h-9 rounded-xl px-3 text-sm",
        md: "h-11 rounded-2xl px-5 text-sm",
        lg: "h-13 rounded-2xl px-7 text-base",
        icon: "h-10 w-10 rounded-xl",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, type = "button", ...props },
  ref,
) {
  return <button ref={ref} type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
});
