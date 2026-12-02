"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import API_BASE_URL from "@/lib/api-config";
import { getSupabaseBrowserClient } from "@/lib/supabase-auth";

export default function AuthCallbackPage() {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let active = true;

    const finishSignIn = async () => {
      try {
        const query = new URLSearchParams(window.location.search);
        const providerError = query.get("error_description") || query.get("error");
        if (providerError) {
          throw new Error(providerError);
        }

        const { data, error: sessionError } =
          await getSupabaseBrowserClient().auth.getSession();

        if (sessionError) throw sessionError;
        if (!data.session?.access_token) {
          throw new Error("Google sign-in did not return an active session.");
        }

        const requestedRole =
          query.get("role") === "SELLER" ? "SELLER" : "BUYER";
        const response = await fetch(`${API_BASE_URL}/api/auth/google`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accessToken: data.session.access_token,
            role: requestedRole,
          }),
        });
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Google sign-in failed.");
        }
        if (!result.token || !result.user) {
          throw new Error("Could not finish signing in. Please try again.");
        }

        const { error: signOutError } =
          await getSupabaseBrowserClient().auth.signOut({ scope: "local" });
        if (signOutError) {
          console.error("Could not clear the temporary Supabase session:", signOutError);
        }

        localStorage.setItem("token", result.token);
        localStorage.setItem("user", JSON.stringify(result.user));
        window.dispatchEvent(new Event("authChanged"));

        router.replace(
          result.user.role === "ADMIN" ? "/admin" : "/dashboard"
        );
      } catch (signInError) {
        console.error("Supabase Google sign-in failed:", signInError);
        if (active) {
          setError(
            signInError instanceof Error
              ? signInError.message
              : "Google sign-in failed. Please try again."
          );
        }
      }
    };

    void finishSignIn();

    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main className="flex min-h-[60vh] items-center justify-center bg-[#f7f7f5] px-4 py-10">
      <section className="w-full max-w-md rounded-xl border border-gray-200 bg-white p-6 text-center shadow-sm">
        {error ? (
          <>
            <h1 className="text-xl font-bold text-[#202226]">
              Couldn&apos;t finish Google sign-in
            </h1>
            <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
              {error}
            </p>
            <Link
              href="/login"
              className="mt-5 inline-block font-semibold text-[#d97706] hover:underline"
            >
              Return to sign in
            </Link>
          </>
        ) : (
          <>
            <h1 className="text-xl font-bold text-[#202226]">
              Finishing sign-in
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Please wait while we securely connect your Rosebod account.
            </p>
          </>
        )}
      </section>
    </main>
  );
}
