import Link from "next/link";
import { requireAdmin } from "@/lib/adminAuth";

const NAV = [
  { href: "/admin", label: "概览" },
  { href: "/admin/units", label: "单元管理" },
  { href: "/admin/audio", label: "音频素材" },
];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-stone-100 lg:grid lg:grid-cols-[220px_1fr]">
      <aside className="bg-slate-800 px-4 py-5 text-white lg:min-h-[calc(100vh-3.5rem)]">
        <Link className="block text-lg font-semibold" href="/admin">
          EsLearn 管理后台
        </Link>
        <nav className="mt-6 space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              className="block rounded-md px-3 py-2 text-sm font-medium text-slate-200 transition hover:bg-slate-700 hover:text-white"
              href={item.href}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <Link
          className="mt-8 block rounded-md px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white"
          href="/"
        >
          返回学习平台
        </Link>
      </aside>
      <section className="min-w-0 p-6">{children}</section>
    </div>
  );
}
