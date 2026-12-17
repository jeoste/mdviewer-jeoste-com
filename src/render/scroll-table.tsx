import type { ComponentProps } from "react"

// A table too wide for the article scrolls in place instead of sliding under the sommaire.
export function ScrollTable(props: ComponentProps<"table">) {
  return (
    <div className="table-scroll">
      <table {...props} />
    </div>
  )
}

// mdxcn Figures look for a <table> among their children: this name lets them still find it.
ScrollTable.graphHost = "table"
