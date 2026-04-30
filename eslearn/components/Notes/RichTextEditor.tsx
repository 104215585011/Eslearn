"use client";

import { useEffect, useState } from "react";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

type RichTextEditorProps = {
  initialContent: Record<string, unknown> | null;
  placeholder: string;
  onSave: (content: Record<string, unknown>) => Promise<void>;
};

export function RichTextEditor({
  initialContent,
  placeholder,
  onSave,
}: RichTextEditorProps) {
  const [pendingContent, setPendingContent] = useState<Record<string, unknown> | null>(
    null,
  );
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">(
    "idle",
  );

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder,
      }),
    ],
    content: initialContent ?? {
      type: "doc",
      content: [{ type: "paragraph" }],
    },
    editorProps: {
      attributes: {
        class:
          "min-h-40 px-3 py-3 text-sm leading-7 text-stone-900 outline-none prose prose-stone max-w-none",
      },
    },
    onUpdate({ editor: activeEditor }) {
      setPendingContent(activeEditor.getJSON() as Record<string, unknown>);
    },
  });

  useEffect(() => {
    if (!pendingContent) {
      return;
    }

    const timer = window.setTimeout(async () => {
      setStatus("saving");
      try {
        await onSave(pendingContent);
        setStatus("saved");
      } catch {
        setStatus("error");
      }
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [onSave, pendingContent]);

  if (!editor) {
    return (
      <div className="min-h-40 border border-stone-200 bg-white px-3 py-3 text-sm text-stone-500">
        Loading editor
      </div>
    );
  }

  return (
    <div className="border border-stone-200 bg-white">
      <div className="flex flex-wrap items-center gap-1 border-b border-stone-200 bg-stone-50 px-2 py-2">
        <ToolbarButton active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
          B
        </ToolbarButton>
        <ToolbarButton active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
          I
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("bulletList")}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          UL
        </ToolbarButton>
        <ToolbarButton
          active={editor.isActive("orderedList")}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          OL
        </ToolbarButton>
        <span className="ml-auto text-xs text-stone-500">
          {status === "saving"
            ? "Saving..."
            : status === "saved"
              ? "Saved"
              : status === "error"
                ? "Save failed"
                : ""}
        </span>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

function ToolbarButton({
  active,
  children,
  onClick,
}: {
  active: boolean;
  children: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      className={[
        "h-8 min-w-8 rounded px-2 text-xs font-semibold transition",
        active ? "bg-blue-600 text-white" : "text-stone-700 hover:bg-stone-200",
      ].join(" ")}
      type="button"
      onClick={onClick}
    >
      {children}
    </button>
  );
}
