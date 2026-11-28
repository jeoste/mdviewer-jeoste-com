import type { ComponentProps } from "react"

const ALERT_LABELS: Record<string, string> = {
  note: "Note",
  tip: "Astuce",
  important: "Important",
  warning: "Attention",
  caution: "Prudence",
}

// GitHub alerts arrive from Comark as <blockquote as="note">.
export function Quote({ as, __node, children, ...rest }: ComponentProps<"blockquote"> & { as?: string; __node?: unknown }) {
  void __node
  const label = as ? ALERT_LABELS[as] : undefined
  if (!label) return <blockquote {...rest}>{children}</blockquote>
  return (
    <blockquote {...rest} role="note" aria-label={label} data-kind={as}>
      <span className="alert-label" aria-hidden="true">
        {label}
      </span>
      {children}
    </blockquote>
  )
}
