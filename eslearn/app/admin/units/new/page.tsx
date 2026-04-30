import { UnitForm } from "@/components/Admin/UnitForm";

export default function NewUnitPage() {
  return (
    <main className="max-w-4xl">
      <header>
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-blue-700">
          Units
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-stone-950">新建单元</h1>
      </header>
      <section className="mt-6 rounded-md border border-stone-200 bg-white p-5 shadow-sm">
        <UnitForm />
      </section>
    </main>
  );
}
