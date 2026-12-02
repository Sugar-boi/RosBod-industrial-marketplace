"use client";

import { useEffect, useMemo, useState } from "react";
import API_BASE_URL from "@/lib/api-config";

export default function SellersPage() {
    const [sellers, setSellers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [emailMessage, setEmailMessage] = useState("");
    const [emailError, setEmailError] = useState("");
    const [resendingId, setResendingId] = useState<number | null>(null);

    useEffect(() => {
        const load = async () => {
            try {
                const token = localStorage.getItem("token");
                const res = await fetch(`${API_BASE_URL}/api/admin/sellers`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const data = await res.json();
                setSellers(Array.isArray(data) ? data : []);
            } catch {
                setSellers([]);
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        if (!q) return sellers;
        return sellers.filter(
            (s) =>
                s.name?.toLowerCase().includes(q) ||
                s.email?.toLowerCase().includes(q) ||
                s.companyName?.toLowerCase().includes(q)
        );
    }, [sellers, search]);

    const resendApprovalEmail = async (sellerId: number) => {
        setEmailMessage("");
        setEmailError("");

        try {
            setResendingId(sellerId);
            const token = localStorage.getItem("token");
            const response = await fetch(
                `${API_BASE_URL}/api/admin/resend-seller-approval/${sellerId}`,
                {
                    method: "POST",
                    headers: { Authorization: `Bearer ${token}` },
                }
            );
            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data.message || "Approval email could not be sent");
            }

            setEmailMessage(data.message || "Approval email sent.");
        } catch (error) {
            setEmailError(
                error instanceof Error
                    ? error.message
                    : "Approval email could not be sent"
            );
        } finally {
            setResendingId(null);
        }
    };

    if (loading) {
        return (
            <div className="min-h-[50vh] bg-[#f7f7f5] p-8">
                <div className="h-8 w-40 animate-pulse rounded bg-gray-200" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#f7f7f5]">
            <div className="mx-auto max-w-[1100px] px-4 py-6 sm:px-6 lg:px-8">
                <h1 className="text-2xl font-extrabold text-[#202226] sm:text-3xl">
                    Sellers
                </h1>
                <p className="mt-1 text-sm text-gray-500">
                    All seller accounts on Rosebod.
                </p>

                {emailMessage && (
                    <p className="mt-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                        {emailMessage}
                    </p>
                )}
                {emailError && (
                    <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                        {emailError}
                    </p>
                )}

                <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search sellers..."
                    className="mt-5 h-11 w-full max-w-md rounded-lg border border-gray-200 bg-white px-4 text-sm outline-none focus:border-[#ff9900]"
                />

                <section className="mt-5 overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px] text-left text-sm">
                            <thead className="bg-[#fafaf9] text-[10px] font-extrabold uppercase tracking-wider text-gray-500">
                                <tr>
                                    <th className="px-4 py-3">Company</th>
                                    <th className="px-4 py-3">Name</th>
                                    <th className="px-4 py-3">Email</th>
                                    <th className="px-4 py-3">Listings</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3">Joined</th>
                                    <th className="px-4 py-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {filtered.map((seller) => (
                                    <tr key={seller.id} className="hover:bg-[#fffaf3]">
                                        <td className="px-4 py-3">
                                            {seller.companyName || "—"}
                                        </td>
                                        <td className="px-4 py-3 font-semibold">
                                            {seller.name}
                                        </td>
                                        <td className="px-4 py-3 text-gray-600">
                                            {seller.email}
                                        </td>
                                        <td className="px-4 py-3">
                                            {seller.listings?.length ??
                                                seller.listing?.length ??
                                                0}
                                        </td>
                                        <td className="px-4 py-3">
                                            <span
                                                className={`rounded-md px-2 py-1 text-[10px] font-bold ${seller.isApproved
                                                    ? "bg-green-50 text-green-700"
                                                    : "bg-orange-50 text-orange-700"
                                                    }`}
                                            >
                                                {seller.isApproved ? "Approved" : "Pending"}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3 text-gray-500">
                                            {seller.createdAt
                                                ? new Date(seller.createdAt).toLocaleDateString(
                                                    "en-NG"
                                                )
                                                : "—"}
                                        </td>
                                        <td className="px-4 py-3">
                                            {seller.isApproved && (
                                                <button
                                                    type="button"
                                                    onClick={() => resendApprovalEmail(seller.id)}
                                                    disabled={resendingId === seller.id}
                                                    className="whitespace-nowrap text-xs font-semibold text-[#d97706] hover:underline disabled:opacity-60"
                                                >
                                                    {resendingId === seller.id
                                                        ? "Sending..."
                                                        : "Resend approval email"}
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </div>
    );
}