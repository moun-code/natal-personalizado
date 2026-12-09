import React from "react";

export type ButtonVariant =
  | "default"
  | "destructive"
  | "outline"
  | "secondary"
  | "ghost"
  | "link"
  | "festive"
  | "chamada";

export type ButtonSize = "default" | "sm" | "lg" | "icon";

const BASE =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-bold tracking-[-0.01em] cursor-pointer transition-all duration-150 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/45 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:cursor-not-allowed [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0";

const VARIANTS: Record<ButtonVariant, string> = {
  chamada: "chamada-response",
  festive:
    "tactile-cta text-white shine hover:brightness-105 motion-safe:transition-transform",
  default:
    "bg-primary text-primary-foreground shadow-[0_3.5px_0_var(--brand-deep)] hover:brightness-105 active:translate-y-[2px] active:shadow-[0_1.5px_0_var(--brand-deep)] disabled:bg-[#e79a9e] disabled:text-white disabled:shadow-none",
  destructive:
    "bg-destructive text-destructive-foreground shadow-[0_3.5px_0_#8f1122] hover:bg-destructive/95 active:translate-y-[2px]",
  outline:
    "border-[1.5px] border-[#e5dfd5] bg-white text-ink shadow-[0_3.5px_0_#dfd8cc] hover:border-[#cfc7b8] hover:bg-[#fffefc] active:translate-y-[2px] active:shadow-[0_1.5px_0_#dfd8cc]",
  secondary:
    "border-[1.5px] border-[#e5dfd5] bg-secondary text-secondary-foreground shadow-[0_3px_0_#dfd8cc] hover:bg-secondary/85 active:translate-y-[2px]",
  ghost: "hover:bg-black/5 hover:text-foreground",
  link: "text-primary font-bold underline-offset-4 hover:underline",
};

const SIZES: Record<ButtonSize, string> = {
  default: "min-h-10 px-4 py-2",
  sm: "min-h-9 rounded-full px-3.5 text-xs",
  lg: "min-h-13 rounded-full px-8 text-base",
  icon: "size-11 p-0",
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "default", size = "default", asChild = false, children, ...props }, ref) => {
    const classes = `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${className}`.trim();
    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<{ className?: string }>;
      return React.cloneElement(child, {
        ...(props as Record<string, unknown>),
        className: `${classes} ${child.props.className || ""}`.trim(),
      });
    }
    return (
      <button ref={ref} className={classes} {...props}>
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
