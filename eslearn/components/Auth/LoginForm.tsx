"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      setMessage("Supabase 环境变量缺失。");
      return;
    }

    setPending(true);
    setMessage(null);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setPending(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    router.replace(searchParams.get("next") ?? "/");
    router.refresh();
  }

  return (
    <form className="space-y-4" onSubmit={submit}>
      <Field label="邮箱">
        <input
          className="h-10 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-blue-500"
          required
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field label="密码">
        <input
          className="h-10 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-blue-500"
          minLength={8}
          required
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      {message ? <p className="text-sm text-red-600">{message}</p> : null}
      <button
        className="h-10 w-full rounded-md bg-stone-950 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "登录中..." : "登录"}
      </button>
      <p className="text-center text-sm text-stone-600">
        还没有账号？{" "}
        <Link className="font-semibold text-blue-700" href="/auth/register">
          注册
        </Link>
      </p>
    </form>
  );
}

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
