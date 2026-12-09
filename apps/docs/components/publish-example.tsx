import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import { publishExampleCode } from "@/lib/examples";

export function PublishExample() {
  return <CodeBlock title="Publish invoice.paid"><Pre><code>{publishExampleCode()}</code></Pre></CodeBlock>;
}
