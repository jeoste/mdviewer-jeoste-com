import { lazy, Suspense, type ComponentProps, type ComponentType } from "react"

function onDemand<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  const Lazy = lazy(load)
  return function OnDemand(props: P) {
    return (
      <Suspense fallback={null}>
        <Lazy {...(props as ComponentProps<typeof Lazy>)} />
      </Suspense>
    )
  }
}

// Maths and diagrams: their code is fetched only when a Document contains one.
export const lazyBlocks = {
  math: onDemand(() => import("./math")),
  mermaid: onDemand(() => import("./mermaid")),
}
