import { forwardRef, type ButtonHTMLAttributes } from "react";
import { clsx } from "clsx";
export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: "primary" | "secondary" | "ghost";
  }
>(function Button({ className, variant = "primary", ...props }, ref) {
  return (
    <button
      ref={ref}
      className={clsx("button", variant, className)}
      {...props}
    />
  );
});
