"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { pdfjs } from "react-pdf";
import { createClient } from "@/lib/supabase/client";
import "@/lib/pdf/utils";

type UnitFormProps = {
  unit?: {
    id: string;
    title: string;
    subtitle: string | null;
    level?: string | null;
    cover_color?: string | null;
    estimated_minutes?: number | null;
    pdf_path: string;
    total_pages: number | null;
  } | null;
};

export function UnitForm({ unit = null }: UnitFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(unit?.title ?? "");
  const [subtitle, setSubtitle] = useState(unit?.subtitle ?? "");
  const [level, setLevel] = useState(unit?.level ?? "A1");
  const [coverColor, setCoverColor] = useState(unit?.cover_color ?? "#2E75B6");
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    String(unit?.estimated_minutes ?? 60),
  );
  const [pdfPath, setPdfPath] = useState(unit?.pdf_path ?? "");
  const [totalPages, setTotalPages] = useState<number | null>(
    unit?.total_pages ?? null,
  );
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function uploadPdf(file: File) {
    const supabase = createClient();
    if (!supabase) {
      setMessage("Supabase 环境变量缺失。");
      return;
    }

    setUploadProgress(10);
    const bytes = await file.arrayBuffer();
    const pdf = await pdfjs.getDocument({ data: bytes.slice(0) }).promise;
    setTotalPages(pdf.numPages);
    setUploadProgress(45);

    const storagePath = `textbooks/${Date.now()}-${file.name}`;
    const { error } = await supabase.storage
      .from("textbooks")
      .upload(storagePath, file, { upsert: true });
    setUploadProgress(100);

    if (error) {
      setMessage(error.message);
      return;
    }

    setPdfPath(storagePath);
    window.setTimeout(() => setUploadProgress(null), 800);
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      setMessage("Supabase 环境变量缺失。");
      return;
    }

    setPending(true);
    setMessage(null);
    const payload = {
      title,
      subtitle,
      level,
      cover_color: coverColor,
      estimated_minutes: Number.parseInt(estimatedMinutes, 10) || 60,
      pdf_path: pdfPath,
      total_pages: totalPages,
    };

    const result = unit
      ? await supabase.from("units").update(payload).eq("id", unit.id).select("id").single()
      : await supabase.from("units").insert(payload).select("id").single();

    setPending(false);
    if (result.error) {
      setMessage(result.error.message);
      return;
    }

    router.push(`/admin/markers/${result.data.id}`);
    router.refresh();
  }

  return (
    <form className="space-y-5" onSubmit={save}>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="单元标题">
          <input className={inputClass} required value={title} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field label="副标题">
          <input className={inputClass} value={subtitle} onChange={(event) => setSubtitle(event.target.value)} />
        </Field>
        <Field label="级别">
          <select className={inputClass} value={level} onChange={(event) => setLevel(event.target.value)}>
            {["A1", "A2", "B1", "B2"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="预计学习时长">
          <input className={inputClass} min="1" type="number" value={estimatedMinutes} onChange={(event) => setEstimatedMinutes(event.target.value)} />
        </Field>
        <Field label="封面色">
          <div className="flex gap-2">
            <input className="h-10 w-14 rounded-md border border-stone-300" type="color" value={coverColor} onChange={(event) => setCoverColor(event.target.value)} />
            <input className={inputClass} value={coverColor} onChange={(event) => setCoverColor(event.target.value)} />
          </div>
        </Field>
        <Field label="总页数">
          <input className={inputClass} readOnly value={totalPages ?? ""} />
        </Field>
      </div>

      <div className="rounded-md border border-dashed border-stone-300 bg-white p-5">
        <label className="block cursor-pointer text-center">
          <span className="text-sm font-semibold text-stone-900">上传 PDF</span>
          <span className="mt-1 block text-sm text-stone-500">
            点击选择教材 PDF，上传后自动读取总页数。
          </span>
          <input
            accept="application/pdf"
            className="sr-only"
            type="file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                void uploadPdf(file);
              }
            }}
          />
        </label>
        {uploadProgress !== null ? (
          <div className="mt-4 h-2 rounded-full bg-stone-200">
            <div className="h-2 rounded-full bg-blue-700" style={{ width: `${uploadProgress}%` }} />
          </div>
        ) : null}
        {pdfPath ? <p className="mt-3 text-xs text-stone-500">{pdfPath}</p> : null}
      </div>

      {message ? <p className="text-sm text-red-600">{message}</p> : null}
      <button
        className="h-10 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white disabled:opacity-60"
        disabled={pending || !pdfPath}
        type="submit"
      >
        {pending ? "保存中..." : "保存并查看触发点"}
      </button>
    </form>
  );
}

const inputClass =
  "h-10 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-blue-500";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-stone-700">{label}</span>
      <span className="mt-1 block">{children}</span>
    </label>
  );
}
