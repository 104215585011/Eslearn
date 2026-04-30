import Link from "next/link";
import { requireAdmin } from "@/lib/adminAuth";

type UnitRow = {
  id: string;
  title: string;
  subtitle: string | null;
  total_pages: number | null;
  vocabulary: { count: number }[];
};

export default async function AdminUnitsPage() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("units")
    .select("id,title,subtitle,total_pages,vocabulary(count)")
    .order("created_at", { ascending: true });

  if (error) {
    console.error("Failed to load admin units", error);
  }

  const units = (data ?? []) as UnitRow[];

  return (
    <main>
      <header className="flex items-end justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">
            Units
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-stone-950">单元管理</h1>
        </div>
        <Link
          className="inline-flex h-10 items-center rounded-md bg-slate-900 px-4 text-sm font-semibold text-white"
          href="/admin/units/new"
        >
          新建单元
        </Link>
      </header>

      <div className="mt-6 overflow-hidden rounded-md border border-stone-200 bg-white shadow-sm">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-stone-50 text-stone-500">
            <tr>
              <th className="px-4 py-3 font-semibold">标题</th>
              <th className="px-4 py-3 font-semibold">总页数</th>
              <th className="px-4 py-3 font-semibold">生词数</th>
              <th className="px-4 py-3 font-semibold">操作</th>
            </tr>
          </thead>
          <tbody>
            {units.map((unit) => (
              <tr key={unit.id} className="border-t border-stone-100">
                <td className="px-4 py-3">
                  <p className="font-semibold text-stone-950">{unit.title}</p>
                  <p className="text-stone-500">{unit.subtitle}</p>
                </td>
                <td className="px-4 py-3">{unit.total_pages ?? "-"}</td>
                <td className="px-4 py-3">{unit.vocabulary?.[0]?.count ?? 0}</td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    <Link className="font-semibold text-blue-700" href={`/admin/units/${unit.id}`}>
                      编辑
                    </Link>
                    <Link className="font-semibold text-amber-700" href={`/admin/markers/${unit.id}`}>
                      触发点
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
            {!units.length ? (
              <tr>
                <td className="px-4 py-8 text-center text-stone-500" colSpan={4}>
                  暂无单元。
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </main>
  );
}
