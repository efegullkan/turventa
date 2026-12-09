"use client";

import { useRef, useState } from "react";
import { Bold, Italic, Heading2, Heading3, List, ListOrdered, Link2, Image as ImageIcon, Quote, Eye, Pencil } from "lucide-react";
import { apiClient, ApiClientError } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { MarkdownContent } from "./markdown-content";

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  token: string;
  minHeight?: number;
}

/** A small Markdown-syntax toolbar over a plain textarea, with a live
 * preview tab — not a WYSIWYG rich-text editor. This is a deliberate
 * choice over pulling in a ProseMirror/Tiptap/Slate-class dependency: the
 * body is stored and transmitted as plain Markdown text (never HTML), so
 * there's no HTML-injection surface to defend on the way in, and
 * rendering (here and on the public post page) goes through the same
 * MarkdownContent component, which only ever turns Markdown syntax into
 * elements and never executes literal HTML the author typed. */
export function MarkdownEditor({ value, onChange, token, minHeight = 360 }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<"write" | "preview">("write");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function applyAround(before: string, after: string, placeholder: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + before.length + selected.length + after.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  }

  function applyLinePrefix(prefix: string) {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const start = textarea.selectionStart;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;
    const next = `${value.slice(0, lineStart)}${prefix}${value.slice(lineStart)}`;
    onChange(next);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefix.length, start + prefix.length);
    });
  }

  function insertLink() {
    applyAround("[", "](https://)", "bağlantı metni");
  }

  async function insertImage(file: File) {
    setIsUploadingImage(true);
    setUploadError(null);
    try {
      const url = await apiClient.upload(file, token);
      const textarea = textareaRef.current;
      const insertion = `![görsel açıklaması](${url})`;
      if (textarea) {
        const start = textarea.selectionStart;
        const next = `${value.slice(0, start)}${insertion}${value.slice(start)}`;
        onChange(next);
      } else {
        onChange(`${value}\n\n${insertion}\n`);
      }
    } catch (err) {
      setUploadError(err instanceof ApiClientError ? err.message : "Görsel yüklenemedi.");
    } finally {
      setIsUploadingImage(false);
    }
  }

  const toolbarButtons = [
    { icon: Bold, label: "Kalın", onClick: () => applyAround("**", "**", "kalın metin") },
    { icon: Italic, label: "İtalik", onClick: () => applyAround("*", "*", "italik metin") },
    { icon: Heading2, label: "Ara Başlık", onClick: () => applyLinePrefix("## ") },
    { icon: Heading3, label: "Küçük Başlık", onClick: () => applyLinePrefix("### ") },
    { icon: Quote, label: "Alıntı", onClick: () => applyLinePrefix("> ") },
    { icon: List, label: "Madde Listesi", onClick: () => applyLinePrefix("- ") },
    { icon: ListOrdered, label: "Numaralı Liste", onClick: () => applyLinePrefix("1. ") },
    { icon: Link2, label: "Bağlantı", onClick: insertLink },
  ];

  return (
    <div className="overflow-hidden rounded-lg border border-border">
      <div className="flex flex-wrap items-center gap-1 border-b border-border bg-surface px-2 py-1.5">
        {mode === "write"
          ? toolbarButtons.map((btn) => (
              <button
                key={btn.label}
                type="button"
                title={btn.label}
                onClick={btn.onClick}
                className="flex h-8 w-8 items-center justify-center rounded-md text-muted hover:bg-white hover:text-dark"
              >
                <btn.icon className="h-4 w-4" />
              </button>
            ))
          : null}

        {mode === "write" ? (
          <>
            <label
              title="Görsel ekle"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-muted hover:bg-white hover:text-dark"
            >
              <ImageIcon className="h-4 w-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                disabled={isUploadingImage}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) insertImage(file);
                }}
              />
            </label>
            {isUploadingImage ? <span className="text-xs text-muted">Yükleniyor...</span> : null}
          </>
        ) : null}

        <div className="ml-auto flex items-center gap-1 rounded-md bg-white p-0.5">
          <button
            type="button"
            onClick={() => setMode("write")}
            className={cn(
              "flex items-center gap-1 rounded px-2 py-1 text-xs font-medium",
              mode === "write" ? "bg-brand/10 text-brand" : "text-muted hover:text-dark"
            )}
          >
            <Pencil className="h-3.5 w-3.5" />
            Yaz
          </button>
          <button
            type="button"
            onClick={() => setMode("preview")}
            className={cn(
              "flex items-center gap-1 rounded px-2 py-1 text-xs font-medium",
              mode === "preview" ? "bg-brand/10 text-brand" : "text-muted hover:text-dark"
            )}
          >
            <Eye className="h-3.5 w-3.5" />
            Önizleme
          </button>
        </div>
      </div>

      {uploadError ? <p className="border-b border-border bg-rose-50 px-3 py-1.5 text-xs text-rose-600">{uploadError}</p> : null}

      {mode === "write" ? (
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Yazınızı Markdown ile yazın. Araç çubuğundaki düğmeler seçili metne biçim uygular."
          style={{ minHeight }}
          className="w-full resize-y bg-white px-4 py-3 font-mono text-sm text-dark placeholder:text-muted/60 focus:outline-none"
        />
      ) : (
        <div className="bg-white px-4 py-3" style={{ minHeight }}>
          {value.trim() ? (
            <MarkdownContent content={value} />
          ) : (
            <p className="text-sm text-muted">Önizlemek için önce yazınızı yazın.</p>
          )}
        </div>
      )}
    </div>
  );
}
