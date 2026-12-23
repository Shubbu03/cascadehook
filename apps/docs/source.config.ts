import { execFileSync } from "node:child_process";
import { pageSchema } from "fumadocs-core/source/schema";
import { defineConfig, defineDocs } from "fumadocs-mdx/config";

// A shallow clone dates every file to the head commit, which would publish the
// same lastmod for every page on each deploy. Omit dates rather than guess, but
// keep the option enabled so the generated page type still has lastModified.
function hasFullGitHistory() {
  try {
    return execFileSync("git", ["rev-parse", "--is-shallow-repository"], { encoding: "utf8" }).trim() === "false";
  } catch {
    return false;
  }
}

// The description is the page's subtitle. When it is too short for a search
// snippet, metaDescription replaces it in the page metadata.
const schema = pageSchema.extend({ metaDescription: pageSchema.shape.description }).refine(
  (page) => {
    const { length } = page.metaDescription ?? page.description ?? "";
    return length >= 120 && length <= 160;
  },
  { message: "The search description must be 120 to 160 characters. Set metaDescription.", path: ["metaDescription"] },
);

export const docs = defineDocs({
  dir: "content/docs",
  docs: { schema, lastModified: hasFullGitHistory() ? true : async () => undefined, postprocess: { includeProcessedMarkdown: true } },
});

export default defineConfig();
