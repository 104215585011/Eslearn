import Link from "next/link";

type UnitCardProps = {
  id: string;
  title: string;
  subtitle: string;
  level: string;
  coverColor: string;
  totalPages: number;
  currentPage: number;
  vocabCount: number;
  hasNotes: boolean;
  estimatedMinutes: number;
};

export function UnitCard({
  id,
  title,
  subtitle,
  level,
  coverColor,
  totalPages,
  currentPage,
  vocabCount,
  hasNotes,
  estimatedMinutes,
}: UnitCardProps) {
  const progress = Math.round((currentPage / Math.max(totalPages, 1)) * 100);

  return (
    <Link
      className="group overflow-hidden rounded-md border border-stone-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
      href={`/textbook/${id}/${currentPage}`}
    >
      <div className="h-2" style={{ backgroundColor: coverColor }} />
      <article className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-stone-950">{title}</h2>
            {subtitle ? (
              <p className="mt-1 text-sm text-stone-600">{subtitle}</p>
            ) : null}
          </div>
          <span className="rounded bg-stone-100 px-2 py-1 text-xs font-semibold text-stone-700">
            {level}
          </span>
        </div>

        <div className="mt-5">
          <div className="flex items-center justify-between text-xs text-stone-500">
            <span>
              第 {currentPage} / {totalPages} 页
            </span>
            <span>{progress}%</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-stone-200">
            <div
              className="h-2 rounded-full bg-blue-700 transition-all"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2 text-xs">
          <span className="rounded bg-blue-50 px-2 py-1 font-medium text-blue-700">
            {estimatedMinutes} 分钟
          </span>
          <span className="rounded bg-emerald-50 px-2 py-1 font-medium text-emerald-700">
            {vocabCount} 个生词
          </span>
          <span
            className={[
              "rounded px-2 py-1 font-medium",
              hasNotes
                ? "bg-amber-50 text-amber-700"
                : "bg-stone-100 text-stone-500",
            ].join(" ")}
          >
            {hasNotes ? "已记笔记" : "未记笔记"}
          </span>
        </div>
      </article>
    </Link>
  );
}
