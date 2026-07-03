import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import { cn } from "../lib/utils";

// Read-only markdown renderer for user/AI content (task descriptions, etc.).
// GFM gives task-list checkboxes and tables; rehype-sanitize strips anything
// unsafe since the source is untrusted. Styled with the typography plugin.
export function Markdown({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "prose prose-sm dark:prose-invert max-w-none",
        // Tighten the defaults so it reads like app text, not an article.
        "prose-headings:font-medium prose-headings:text-foreground prose-p:my-2 prose-pre:bg-muted prose-pre:text-foreground prose-code:before:content-none prose-code:after:content-none prose-li:my-0.5 prose-a:text-primary",
        // Task-list checkboxes render disabled; give them a little room.
        "[&_input]:mr-1.5 [&_li:has(input)]:list-none [&_ul:has(input)]:pl-1",
        className,
      )}
    >
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeSanitize]}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
