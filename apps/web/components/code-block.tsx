import { CopyButton } from "@/components/copy-button";

// The button sits beside the scrolling code, not over it, so it never covers a long line.
// `pre` resets use `!` because the prose wrappers style descendant `pre` elements.
export function CodeBlock({ children }: { children: string }) {
  return (
    <div data-ui="code-block" className="mt-3 flex items-start rounded-[10px] border border-solid border-border bg-surface">
      <pre className="m-0! min-w-0 flex-1 overflow-x-auto rounded-none! border-0! bg-transparent!"><code>{children}</code></pre>
      <div className="shrink-0 p-1">
        <CopyButton value={children} label="Copy code" iconOnly />
      </div>
    </div>
  );
}
