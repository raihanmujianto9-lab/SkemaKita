"use client";

import ReactMarkdown from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import "katex/dist/katex.min.css";

interface MarkdownRendererProps {
  content: string;
  className?: string;
  inline?: boolean;
}

function normalizeLatexBackslashes(raw: string): string {
  // Convert double-escaped LaTeX commands (e.g. \\times, \\text, \\frac) to single backslash
  return raw.replace(/\\\\([a-zA-Z]+)/g, "\\$1");
}

export function MarkdownRenderer({
  content,
  className = "",
  inline = false,
}: MarkdownRendererProps) {
  if (!content || !content.trim()) {
    return null;
  }

  const normalizedContent = normalizeLatexBackslashes(content);

  if (inline) {
    return (
      <span
        className={`skema-markdown-inline leading-relaxed break-words ${className}`}
      >
        <ReactMarkdown
          remarkPlugins={[remarkGfm, remarkMath]}
          rehypePlugins={[rehypeKatex]}
          components={{
            p: ({ children }) => <span>{children}</span>,
            strong: ({ children }) => (
              <strong className="font-bold text-heading">{children}</strong>
            ),
            em: ({ children }) => <em className="italic">{children}</em>,
            code: ({ children }) => (
              <code className="rounded bg-slate-100 px-1 py-0.5 text-[0.9em] font-mono text-primary">
                {children}
              </code>
            ),
          }}
        >
          {normalizedContent}
        </ReactMarkdown>
      </span>
    );
  }

  return (
    <div
      className={`skema-markdown text-sm sm:text-[15px] leading-relaxed text-body break-words [&_.katex-display]:overflow-x-auto [&_.katex-display]:py-2 ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-4 mb-2 text-xl font-extrabold text-heading first:mt-0">
              {children}
            </h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-4 mb-2 text-lg font-extrabold text-heading first:mt-0">
              {children}
            </h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-3 mb-1.5 text-base font-bold text-heading first:mt-0">
              {children}
            </h3>
          ),
          p: ({ children }) => (
            <p className="mb-3 last:mb-0 leading-relaxed">{children}</p>
          ),
          ul: ({ children }) => (
            <ul className="mb-3 last:mb-0 list-disc pl-5 space-y-1">
              {children}
            </ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-3 last:mb-0 list-decimal pl-5 space-y-1">
              {children}
            </ol>
          ),
          li: ({ children }) => <li className="leading-relaxed">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-bold text-heading">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,
          blockquote: ({ children }) => (
            <blockquote className="my-3 border-l-4 border-primary bg-primary-light/50 pl-4 py-2 pr-3 rounded-r-xl text-heading">
              {children}
            </blockquote>
          ),
          code: ({ className: codeClassName, children }) => {
            const isBlock = Boolean(codeClassName?.includes("language-"));
            if (isBlock) {
              return (
                <code className="block overflow-x-auto rounded-xl bg-slate-900 text-slate-100 p-3.5 text-xs font-mono my-3">
                  {children}
                </code>
              );
            }
            return (
              <code className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[0.9em] font-mono text-primary">
                {children}
              </code>
            );
          },
          table: ({ children }) => (
            <div className="my-3 overflow-x-auto rounded-xl border border-border">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                {children}
              </table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border-b border-border bg-background px-3 py-2 font-bold text-heading">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border-b border-border/60 px-3 py-2">{children}</td>
          ),
          hr: () => <hr className="my-4 border-border" />,
        }}
      >
        {normalizedContent}
      </ReactMarkdown>
    </div>
  );
}
