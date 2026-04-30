"use client";

import { useState } from "react";
import { Howl } from "howler";
import { parseTrackNumber } from "@/lib/adminTools";
import { createClient } from "@/lib/supabase/client";

type AudioFile = {
  name: string;
  size?: number | null;
  created_at?: string | null;
};

type AudioManagerProps = {
  initialFiles: AudioFile[];
};

export function AudioManager({ initialFiles }: AudioManagerProps) {
  const [files, setFiles] = useState(initialFiles);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [message, setMessage] = useState<string | null>(null);

  async function upload(filesToUpload: FileList | null) {
    if (!filesToUpload?.length) {
      return;
    }
    const supabase = createClient();
    if (!supabase) {
      setMessage("Supabase 环境变量缺失。");
      return;
    }

    await Promise.all(
      Array.from(filesToUpload).map(async (file) => {
        setProgress((current) => ({ ...current, [file.name]: 15 }));
        const path = `${Date.now()}-${file.name}`;
        const { error } = await supabase.storage.from("audio").upload(path, file, {
          upsert: true,
        });
        setProgress((current) => ({ ...current, [file.name]: 100 }));
        if (error) {
          setMessage(error.message);
          return;
        }
        setFiles((current) => [
          { name: path, size: file.size, created_at: new Date().toISOString() },
          ...current,
        ]);
      }),
    );
  }

  function preview(name: string) {
    const supabase = createClient();
    const publicUrl = supabase?.storage.from("audio").getPublicUrl(name).data.publicUrl;
    if (publicUrl) {
      new Howl({ src: [publicUrl], html5: true }).play();
    }
  }

  async function remove(name: string) {
    const supabase = createClient();
    if (!supabase) {
      return;
    }
    const { error } = await supabase.storage.from("audio").remove([name]);
    if (error) {
      setMessage(error.message);
      return;
    }
    setFiles((current) => current.filter((file) => file.name !== name));
  }

  return (
    <div className="space-y-5">
      <label className="block cursor-pointer rounded-md border border-dashed border-stone-300 bg-white p-6 text-center shadow-sm">
        <span className="text-sm font-semibold text-stone-950">批量上传音频</span>
        <span className="mt-1 block text-sm text-stone-500">
          支持 MP3 / AAC，上传后会自动识别文件名里的轨道编号。
        </span>
        <input
          accept="audio/mpeg,audio/aac,audio/mp3"
          className="sr-only"
          multiple
          type="file"
          onChange={(event) => void upload(event.target.files)}
        />
      </label>

      {message ? <p className="text-sm text-red-600">{message}</p> : null}
      {Object.entries(progress).map(([name, value]) => (
        <div key={name} className="rounded-md border border-stone-200 bg-white p-3">
          <div className="flex justify-between text-xs text-stone-500">
            <span>{name}</span>
            <span>{value}%</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-stone-200">
            <div className="h-2 rounded-full bg-blue-700" style={{ width: `${value}%` }} />
          </div>
        </div>
      ))}

      <div className="overflow-hidden rounded-md border border-stone-200 bg-white shadow-sm">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-3 font-semibold">文件名</th>
              <th className="px-4 py-3 font-semibold">轨道编号</th>
              <th className="px-4 py-3 font-semibold">大小</th>
              <th className="px-4 py-3 font-semibold">操作</th>
            </tr>
          </thead>
          <tbody>
            {files.map((file) => (
              <tr key={file.name} className="border-t border-stone-100">
                <td className="px-4 py-3 font-medium text-stone-950">{file.name}</td>
                <td className="px-4 py-3">{parseTrackNumber(file.name) ?? "-"}</td>
                <td className="px-4 py-3">{formatSize(file.size ?? 0)}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <button className="font-semibold text-blue-700" type="button" onClick={() => preview(file.name)}>
                      预览
                    </button>
                    <button className="font-semibold text-red-700" type="button" onClick={() => void remove(file.name)}>
                      删除
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!files.length ? (
              <tr>
                <td className="px-4 py-8 text-center text-stone-500" colSpan={4}>
                  暂无音频素材。
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function formatSize(size: number) {
  if (!size) {
    return "-";
  }
  return `${(size / 1024 / 1024).toFixed(2)} MB`;
}
