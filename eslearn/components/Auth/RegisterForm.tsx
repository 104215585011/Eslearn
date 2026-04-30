"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function RegisterForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password.length < 8) {
      setMessage("密码至少需要 8 位。");
      return;
    }
    if (password !== confirmPassword) {
      setMessage("两次输入的密码不一致。");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      setMessage("Supabase 环境变量缺失。");
      return;
    }

    setPending(true);
    setMessage(null);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    setPending(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setSuccess(true);
  }

  if (success) {
    return (
      <div className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm leading-6 text-emerald-800">
        注册成功。请查收验证邮件，完成确认后返回登录。
      </div>
    );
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
      <Field label="确认密码">
        <input
          className="h-10 w-full rounded-md border border-stone-300 px-3 text-sm outline-none focus:border-blue-500"
          minLength={8}
          required
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
      </Field>
      {message ? <p className="text-sm text-red-600">{message}</p> : null}
      <button
        className="h-10 w-full rounded-md bg-stone-950 text-sm font-semibold text-white transition hover:bg-stone-800 disabled:opacity-60"
        disabled={pending}
        type="submit"
      >
        {pending ? "注册中..." : "注册"}
      </button>
      <p className="text-center text-sm text-stone-600">
        已有账号？{" "}
        <Link className="font-semibold text-blue-700" href="/auth/login">
          登录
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
