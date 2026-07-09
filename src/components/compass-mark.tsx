import type { CSSProperties, HTMLAttributes } from "react"
import { cn } from "@/lib/utils"

export type CompassMarkVariant = "bare" | "badge" | "hero"

export interface CompassMarkProps extends Omit<HTMLAttributes<HTMLSpanElement>, "children" | "role" | "aria-label" | "aria-hidden"> {
  size?: number
  variant?: CompassMarkVariant
  animated?: boolean
  label?: string
  className?: string
}

const TICKS = Array.from({ length: 8 }, (_, index) => index)

export function CompassMark({
  size = 32,
  variant = "badge",
  animated = false,
  label,
  className,
  style,
  ...rest
}: CompassMarkProps) {
  const mergedStyle = {
    ...(style as CSSProperties | undefined),
    "--compass-size": `${size}px`,
  } as CSSProperties & { "--compass-size": string }

  return (
    <span
      {...rest}
      style={mergedStyle}
      className={cn(
        "compass-mark",
        `compass-mark--${variant}`,
        animated && "compass-mark--animated",
        className,
      )}
      {...(label
        ? {
            role: "img" as const,
            "aria-label": label,
          }
        : {
            "aria-hidden": true as const,
          })}
    >
      {variant !== "bare" ? <span aria-hidden="true" className="compass-mark__shell" /> : null}

      <span aria-hidden="true" className="compass-mark__dial">
        <span aria-hidden="true" className="compass-mark__ring compass-mark__ring--outer" />
        <span aria-hidden="true" className="compass-mark__ring compass-mark__ring--inner" />

        {TICKS.map((tick) => (
          <span
            key={tick}
            aria-hidden="true"
            className="compass-mark__tick"
            style={{ "--compass-tick-rotation": `${tick * 45}deg` } as CSSProperties & { "--compass-tick-rotation": string }}
          />
        ))}

        <span aria-hidden="true" className="compass-mark__needle" />
        <span aria-hidden="true" className="compass-mark__cap" />
      </span>

      {variant === "hero" ? <span aria-hidden="true" className="compass-mark__halo" /> : null}
    </span>
  )
}

export default CompassMark
