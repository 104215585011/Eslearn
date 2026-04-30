"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const LINKS = [
  { href: "/", label: "首页" },
  { href: "/textbook/test-id/1", label: "教材" },
  { href: "/vocabulary", label: "生词本" },
  { href: "/notes/test-id", label: "我的笔记" },
  { href: "/phonics", label: "语音入门" },
];

type NavbarClientProps = {
  email: string | null;
};

export function NavbarClient({ email }: NavbarClientProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  async function signOut() {
    const supabase = createClient();
    await supabase?.auth.signOut();
    setMenuOpen(false);
    router.replace("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <Link className="text-lg font-semibold text-stone-950" href="/">
          EsLearn
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              className="rounded px-3 py-2 text-sm font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-950"
              href={link.href}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden md:block">
          {email ? (
            <div className="relative">
              <button
                className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-700 text-sm font-semibold uppercase text-white"
                type="button"
                onClick={() => setMenuOpen((current) => !current)}
              >
                {email.slice(0, 1)}
              </button>
              {menuOpen ? (
                <div className="absolute right-0 mt-2 w-48 rounded-md border border-stone-200 bg-white p-2 shadow-lg">
                  <p className="truncate px-2 py-2 text-xs text-stone-500">{email}</p>
                  <button
                    className="w-full rounded px-2 py-2 text-left text-sm font-medium text-stone-700 hover:bg-stone-100"
                    type="button"
                    onClick={signOut}
                  >
                    退出登录
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <Link
              className="rounded-md bg-stone-950 px-3 py-2 text-sm font-semibold text-white"
              href="/auth/login"
            >
              登录
            </Link>
          )}
        </div>
        <button
          aria-expanded={open}
          aria-label="Toggle navigation"
          className="rounded-md p-2 text-stone-600 hover:bg-stone-100 md:hidden"
          type="button"
          onClick={() => setOpen((current) => !current)}
        >
          <span className="block h-0.5 w-5 bg-current" />
          <span className="mt-1 block h-0.5 w-5 bg-current" />
          <span className="mt-1 block h-0.5 w-5 bg-current" />
        </button>
      </div>
      {open ? (
        <nav className="border-t border-stone-200 bg-white px-6 py-3 md:hidden">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              className="block rounded px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100"
              href={link.href}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          {email ? (
            <button
              className="mt-2 block w-full rounded px-3 py-2 text-left text-sm font-medium text-stone-700 hover:bg-stone-100"
              type="button"
              onClick={signOut}
            >
              退出登录
            </button>
          ) : (
            <Link
              className="mt-2 block rounded px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
              href="/auth/login"
              onClick={() => setOpen(false)}
            >
              登录
            </Link>
          )}
        </nav>
      ) : null}
    </header>
  );
}
