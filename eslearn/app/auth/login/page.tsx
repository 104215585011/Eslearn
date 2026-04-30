import { Suspense } from "react";
import { LoginForm } from "@/components/Auth/LoginForm";

export default function LoginPage() {
  return (
    <main className="min-h-[calc(100vh-3.5rem)] bg-stone-50 px-6 py-12">
      <section className="mx-auto max-w-md rounded-md border border-stone-200 bg-white p-6 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-700">
          EsLearn
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-stone-950">登录</h1>
        <p className="mt-2 text-sm text-stone-600">
          登录后同步你的生词、笔记和阅读进度。
        </p>
        <div className="mt-6">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
