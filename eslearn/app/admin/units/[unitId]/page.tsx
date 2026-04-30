import { notFound } from "next/navigation";
import { UnitForm } from "@/components/Admin/UnitForm";
import { requireAdmin } from "@/lib/adminAuth";

type EditUnitPageProps = {
  params: {
    unitId: string;
  };
};

export default async function EditUnitPage({ params }: EditUnitPageProps) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("units")
    .select("*")
    .eq("id", params.unitId)
    .maybeSingle();

  if (error || !data) {
    notFound();
  }

  return (
    <main className="max-w-4xl">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">
          Units
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-stone-950">编辑单元</h1>
      </header>
      <section className="mt-6 rounded-md border border-stone-200 bg-white p-5 shadow-sm">
        <UnitForm unit={data} />
      </section>
    </main>
  );
}
