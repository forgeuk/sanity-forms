"use client";

import * as React from "react";
import { DayPicker, getDefaultClassNames } from "react-day-picker";
import { ChevronLeftIcon, ChevronRightIcon, ChevronDownIcon } from "lucide-react";

import { Button, buttonVariants } from "./button";
import { cn } from "../../lib/utils";

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "label",
  components,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  const defaultClassNames = getDefaultClassNames();

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      className={cn("group/calendar bg-background p-2", className)}
      classNames={{
        root: cn("w-fit", defaultClassNames.root),
        months: cn(
          "relative flex flex-col gap-4 md:flex-row",
          defaultClassNames.months,
        ),
        month: cn("flex w-full flex-col gap-4", defaultClassNames.month),
        nav: cn(
          "absolute inset-x-0 top-0 flex w-full items-center justify-between gap-1",
          defaultClassNames.nav,
        ),
        button_previous: cn(
          buttonVariants({ variant: "custom", size: "none" }),
          "size-7 p-0 select-none text-foreground hover:bg-accent hover:text-accent-foreground aria-disabled:opacity-50",
          defaultClassNames.button_previous,
        ),
        button_next: cn(
          buttonVariants({ variant: "custom", size: "none" }),
          "size-7 p-0 select-none text-foreground hover:bg-accent hover:text-accent-foreground aria-disabled:opacity-50",
          defaultClassNames.button_next,
        ),
        month_caption: cn(
          "flex h-7 w-full items-center justify-center px-8",
          defaultClassNames.month_caption,
        ),
        dropdowns: cn(
          "flex h-7 w-full items-center justify-center gap-1.5 text-sm font-medium",
          defaultClassNames.dropdowns,
        ),
        dropdown_root: cn("relative rounded-md", defaultClassNames.dropdown_root),
        dropdown: cn("absolute inset-0 opacity-0", defaultClassNames.dropdown),
        caption_label: cn(
          captionLayout === "label"
            ? "text-sm font-medium select-none"
            : "flex items-center gap-1 rounded-md text-sm font-medium [&>svg]:size-3.5 [&>svg]:text-muted-foreground",
          defaultClassNames.caption_label,
        ),
        month_grid: cn("w-full border-collapse", defaultClassNames.month_grid),
        weekdays: cn("flex", defaultClassNames.weekdays),
        weekday: cn(
          "flex-1 text-xs font-normal text-muted-foreground",
          defaultClassNames.weekday,
        ),
        week: cn("mt-2 flex w-full", defaultClassNames.week),
        day: cn(
          "relative aspect-square h-full w-full p-0 text-center",
          defaultClassNames.day,
        ),
        today: cn("rounded-md bg-muted text-foreground", defaultClassNames.today),
        outside: cn(
          "text-muted-foreground opacity-50",
          defaultClassNames.outside,
        ),
        disabled: cn(
          "text-muted-foreground opacity-50",
          defaultClassNames.disabled,
        ),
        hidden: cn("invisible", defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Root: ({ className: rootClassName, rootRef, ...rootProps }) => (
          <div
            data-slot="calendar"
            ref={rootRef}
            className={cn(rootClassName)}
            {...rootProps}
          />
        ),
        Chevron: ({ className: chevronClassName, orientation, ...chevronProps }) =>
          orientation === "left" ? (
            <ChevronLeftIcon className={cn("size-4", chevronClassName)} {...chevronProps} />
          ) : orientation === "right" ? (
            <ChevronRightIcon className={cn("size-4", chevronClassName)} {...chevronProps} />
          ) : (
            <ChevronDownIcon className={cn("size-4", chevronClassName)} {...chevronProps} />
          ),
        DayButton: ({
          className: dayButtonClassName,
          day,
          modifiers,
          ...dayButtonProps
        }) => (
          <Button
            variant="custom"
            size="none"
            data-day={day.date.toISOString()}
            className={cn(
              "flex size-7 items-center justify-center rounded-md border-0 p-0 text-sm font-normal transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50",
              modifiers.selected && "bg-primary text-primary-foreground hover:bg-primary hover:text-primary-foreground",
              dayButtonClassName,
            )}
            {...dayButtonProps}
          />
        ),
        ...components,
      }}
      {...props}
    />
  );
}

export { Calendar };
