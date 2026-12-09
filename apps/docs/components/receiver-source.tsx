import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import { receiverSource, type ReceiverFile } from "@/lib/examples";

export async function ReceiverSource({ file }: { file: ReceiverFile }) {
  const code = await receiverSource(file);
  return (
    <CodeBlock title={file}>
      <Pre><code>{code}</code></Pre>
    </CodeBlock>
  );
}
