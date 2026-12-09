import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/** Only internal links, mailto:, tel:, and http(s): survive — everything
 * else (javascript:, data:, vbscript:, etc.) is stripped to an empty href
 * rather than rendered as a clickable link. This is the one place blog
 * body content ever turns into an <a href>, so it's the one place this
 * needs to be enforced. */
function safeUrlTransform(url: string): string {
  if (/^(https?:|mailto:|tel:|\/|#)/i.test(url)) return url;
  return "";
}

interface MarkdownContentProps {
  content: string;
  className?: string;
}

/** Renders author-written Markdown as React elements — never as raw HTML.
 * react-markdown only turns Markdown syntax into elements; literal HTML a
 * user typed in the source is escaped as plain text, not executed, so this
 * is safe by construction (on top of the server already stripping tags on
 * save — see apps/api/src/utils/blog.ts). */
export function MarkdownContent({ content, className }: MarkdownContentProps) {
  return (
    <div className={cn("prose-blog", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} urlTransform={safeUrlTransform}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
