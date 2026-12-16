import Link from "next/link";
import type { ReactNode } from "react";

type StaticInfoPageProps = {
  eyebrow: string;
  title: string;
  intro: string;
  lastUpdated?: string;
  children: ReactNode;
};

export function InfoSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
      <h2 className="text-lg font-bold text-[#202226]">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-7 text-gray-600">
        {children}
      </div>
    </section>
  );
}

export default function StaticInfoPage({
  eyebrow,
  title,
  intro,
  lastUpdated,
  children,
}: StaticInfoPageProps) {
  return (
    <main className="min-h-screen bg-[#f7f7f5] px-4 py-10 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-4xl">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-gray-500">
          <Link href="/" className="hover:text-orange-700">
            Home
          </Link>
          <span className="mx-2" aria-hidden="true">
            /
          </span>
          <span aria-current="page">{title}</span>
        </nav>

        <header className="mb-8 rounded-2xl bg-slate-950 px-6 py-9 text-white sm:px-9">
          <p className="text-sm font-semibold uppercase tracking-wide text-orange-400">
            {eyebrow}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{title}</h1>
          <p className="mt-4 max-w-3xl leading-7 text-slate-300">{intro}</p>
          {lastUpdated && (
            <p className="mt-4 text-xs text-slate-400">
              Last updated: {lastUpdated}
            </p>
          )}
        </header>

        <div className="space-y-5">{children}</div>
      </div>
    </main>
  );
}
