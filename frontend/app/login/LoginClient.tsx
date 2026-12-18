"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import API_BASE_URL from "@/lib/api-config";
import {
  getPasswordRequirements,
  isPasswordPolicyMet,
} from "@/lib/password-policy";
import GoogleSignInButton from "@/components/GoogleSignInButton";

export default function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [passwordUpdateRequired, setPasswordUpdateRequired] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const newPasswordRequirements = getPasswordRequirements(newPassword);

  const sessionExpired =
    searchParams.get("reason") === "session-expired";

  const completeLogin = (data: { token: string; user: { role: string } }) => {
    localStorage.setItem("token", data.token);
    localStorage.setItem("user", JSON.stringify(data.user));
    window.dispatchEvent(new Event("authChanged"));

    if (data.user.role === "ADMIN") {
      router.push("/admin");
    } else {
      router.push("/dashboard");
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      setLoading(true);

      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        if (
          response.status === 403 &&
          data.code === "PASSWORD_UPDATE_REQUIRED"
        ) {
          setPasswordUpdateRequired(true);
          setError(null);
          return;
        }

        if (
          response.status === 403 &&
          (data.message || "").toLowerCase().includes("verify")
        ) {
          setError(
            "Please verify your email. Redirecting to verification..."
          );
          router.push(
            `/verify-email?email=${encodeURIComponent(email.trim().toLowerCase())}`
          );
          return;
        }

        setError(data.message || "Invalid email or password");
        return;
      }

      if (!data.token || !data.user) {
        setError("Login failed. Please try again.");
        return;
      }

      completeLogin(data);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isPasswordPolicyMet(newPassword)) {
      setError(
        "Password must be at least 8 characters and include an uppercase letter, a number, and a special character."
      );
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setError("Passwords do not match");
      return;
    }

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          currentPassword: password,
          password: newPassword,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Password update failed");
        return;
      }

      if (!data.token || !data.user) {
        setError("Password update failed. Please try again.");
        return;
      }

      completeLogin(data);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async (credential: string) => {
    try {
      setError(null);
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ credential, role: "BUYER" }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Google sign-in failed");
        return;
      }

      if (!data.token || !data.user) {
        setError("Google sign-in failed. Please try again.");
        return;
      }

      completeLogin(data);
    } catch {
      setError("Google sign-in failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#f7f7f5] px-4 py-8 sm:px-6 lg:px-10">
      <div className="mx-auto grid max-w-[430px] gap-5">
        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="relative h-[125px] overflow-hidden bg-[#24272a]">
            <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/45 to-black/20" />
            <div className="relative flex h-full flex-col justify-center px-6 text-white">
              <div className="mb-2 flex items-center gap-2">
                <img
                  src="/logo1.jpg"
                  alt=""
                  className="h-6 w-6 rounded object-cover"
                />
                <span className="text-sm font-extrabold">ROSEBOD</span>
              </div>
              <p className="text-[10px] text-gray-200">
                Nigeria&apos;s Industrial Marketplace
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-7">
            <h1 className="text-xl font-bold text-[#202226]">
              {passwordUpdateRequired
                ? "Update your password"
                : "Sign in to your account"}
            </h1>

            {passwordUpdateRequired ? (
              <p className="mt-1 text-xs text-gray-500">
                Your current password needs to be updated before you can continue.
              </p>
            ) : (
              <p className="mt-1 text-xs text-gray-500">
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="font-medium text-[#d97706] hover:underline"
                >
                  Register free
                </Link>
              </p>
            )}

            {sessionExpired && (
              <div className="mt-5 rounded-lg border border-orange-200 bg-orange-50 p-3">
                <p className="text-xs font-bold text-orange-800">
                  Your session has expired
                </p>
                <p className="mt-1 text-[11px] leading-4 text-orange-700">
                  Please sign in again to continue.
                </p>
              </div>
            )}

            {passwordUpdateRequired ? (
              <form onSubmit={handlePasswordUpdate} className="mt-6 space-y-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-[#202226]">
                    Account
                  </label>
                  <p className="rounded-md border border-gray-200 bg-gray-50 px-3 py-3 text-sm text-gray-600">
                    {email.trim().toLowerCase()}
                  </p>
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-[#202226]">
                    Current password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-base outline-none focus:border-[#ff9900] focus:ring-2 focus:ring-orange-100 sm:text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-[#202226]">
                    New password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    pattern={"(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\\s]).{8,}"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-base outline-none focus:border-[#ff9900] focus:ring-2 focus:ring-orange-100 sm:text-sm"
                  />
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[9px]">
                    <span className={newPasswordRequirements.length ? "text-green-600" : "text-gray-400"}>
                      ● 8+ characters
                    </span>
                    <span className={newPasswordRequirements.uppercase ? "text-green-600" : "text-gray-400"}>
                      ● Uppercase letter
                    </span>
                    <span className={newPasswordRequirements.number ? "text-green-600" : "text-gray-400"}>
                      ● Number
                    </span>
                    <span className={newPasswordRequirements.special ? "text-green-600" : "text-gray-400"}>
                      ● Special character
                    </span>
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-[#202226]">
                    Confirm new password
                  </label>
                  <input
                    type="password"
                    required
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                    className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-base outline-none focus:border-[#ff9900] focus:ring-2 focus:ring-orange-100 sm:text-sm"
                  />
                </div>
                {error && (
                  <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#ff9900] text-xs font-extrabold text-white transition hover:bg-[#e88b00] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {loading ? "Updating password..." : "Update password and continue"}
                </button>
                <Link
                  href="/forgot-password"
                  className="block text-center text-xs font-medium text-[#d97706] hover:underline"
                >
                  Forgot your current password?
                </Link>
              </form>
            ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-[#202226]">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value.toLowerCase())}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 text-base outline-none transition placeholder:text-gray-400 focus:border-[#ff9900] focus:ring-2 focus:ring-orange-100 sm:text-sm"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[11px] font-semibold text-[#202226]">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="h-11 w-full rounded-md border border-gray-300 bg-white px-3 pr-11 text-base outline-none transition placeholder:text-gray-400 focus:border-[#ff9900] focus:ring-2 focus:ring-orange-100 sm:text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? "◉" : "◌"}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px]">
                <label className="flex cursor-pointer items-center gap-1.5 text-gray-500">
                  <input
                    type="checkbox"
                    className="h-3 w-3 accent-[#ff9900]"
                  />
                  Remember me
                </label>

                <Link
                  href="/forgot-password"
                  className="font-medium text-gray-500 hover:text-[#d97706]"
                >
                  Forgot password?
                </Link>
              </div>

              {error && (
                <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-600">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-[#ff9900] text-xs font-extrabold text-white transition hover:bg-[#e88b00] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In →"}
              </button>

              <div className="flex items-center gap-3 py-1">
                <div className="h-px flex-1 bg-gray-200" />
                <span className="text-[10px] text-gray-400">or</span>
                <div className="h-px flex-1 bg-gray-200" />
              </div>
            </form>
            )}

            {!passwordUpdateRequired && (
              <div className="mt-4 flex justify-center">
                {loading ? (
                  <p className="text-sm text-gray-500">
                    Completing Google sign-in...
                  </p>
                ) : (
                  <GoogleSignInButton
                    onCredential={(credential) =>
                      void handleGoogleSignIn(credential)
                    }
                    onError={setError}
                  />
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}