import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "../../lib/utils";

const buttonVariants = cva(
  "focus-visible:border-ring cursor-pointer focus-visible:ring-ring/50 rounded-[400px] transition-colors duration-200 border border-transparent bg-clip-padding text-[0.8125em]/4.5 font-light focus-visible:ring-3 inline-flex items-center justify-center whitespace-nowrap transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none active:scale-95 shrink-0 [&_svg]:shrink-0 outline-none group/button select-none",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-primary-hover hover:text-primary-hover-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover",
        outline: "border border-primary text-foreground hover:bg-foreground/10",
        text: "text-foreground hover:text-primary underline-offset-4 hover:underline",
        link: "text-primary underline",
        plaintext: "font-bold underline text-base! text-primary p-0! min-w-0!",
        custom: "",
      },
      size: {
        none: "",
        default: "px-8 py-3 max-lg:min-w-50",
        lg: "px-5 py-2.5 lg:px-8 lg:py-3 lg:text-base",
        icon: "size-8 lg:size-9.5 flex items-center justify-center p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
