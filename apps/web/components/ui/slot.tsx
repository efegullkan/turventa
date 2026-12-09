import * as React from "react";

interface SlotProps extends React.HTMLAttributes<HTMLElement> {
  children?: React.ReactNode;
}

/**
 * Minimal `asChild` helper: merges props/className onto a single child
 * element instead of rendering an extra wrapper node.
 */
export const Slot = React.forwardRef<HTMLElement, SlotProps>(({ children, ...props }, ref) => {
  if (!React.isValidElement(children)) {
    return null;
  }

  const child = children as React.ReactElement<Record<string, unknown>>;

  return React.cloneElement(child, {
    ...props,
    ...child.props,
    className: [props.className, child.props.className].filter(Boolean).join(" "),
    ref,
  });
});
Slot.displayName = "Slot";
