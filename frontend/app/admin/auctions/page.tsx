"use client";

import { useEffect, useState } from "react";
import API_BASE_URL from "@/lib/api-config";
import Link from "next/link";
import DeleteConfirmationDialog from "@/components/DeleteConfirmationDialog";

type AuctionImage = string | { imageUrl?: string };

type AdminAuction = {
    id: number;
    startingBid: number | string;
    currentBid: number | string;
    listing?: {
        title?: string;
        category?: { name?: string };
        isApproved?: boolean;
        images?: AuctionImage[];
        listingimage?: AuctionImage[];
        seller?: { name?: string };
        user?: { name?: string };
    };
};

const errorMessage = (error: unknown, fallback: string) =>
    error instanceof Error ? error.message : fallback;

export default function AuctionsPage() {
    const [auctions, setAuctions] =
        useState<AdminAuction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [deletingAuctionId, setDeletingAuctionId] = useState<number | null>(null);
    const [pendingAuction, setPendingAuction] = useState<AdminAuction | null>(null);
    const [success, setSuccess] = useState("");

    useEffect(() => {
        const fetchAuctions =
            async () => {
                try {
                    const token = localStorage.getItem("token");
                    if (!token) throw new Error("Please sign in as admin.");

                    const res = await fetch(
                        `${API_BASE_URL}/api/admin/auctions`,
                        {
                            headers: {
                                Authorization: `Bearer ${token}`,
                            },
                        }
                    );
                    const data = await res.json();
                    if (!res.ok) {
                        throw new Error(data.message || "Failed to load auctions");
                    }

                    setAuctions(Array.isArray(data) ? data : []);
                } catch (err: unknown) {
                    console.error(err);
                    setError(errorMessage(err, "Failed to load auctions"));
                } finally {
                    setLoading(false);
                }
            };

        fetchAuctions();
    }, []);

    const deleteAuction = async () => {
        if (!pendingAuction) return;
        try {
            setError("");
            setSuccess("");
            setDeletingAuctionId(pendingAuction.id);
            const token = localStorage.getItem("token");
            if (!token) throw new Error("Please sign in as admin.");

            const res = await fetch(
                `${API_BASE_URL}/api/admin/auctions/${pendingAuction.id}`,
                {
                    method: "DELETE",
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );
            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || "Failed to delete auction");
            }

            setAuctions((current) =>
                current.filter((item) => item.id !== pendingAuction.id)
            );
            setSuccess("Auction and its listing were deleted successfully.");
            setPendingAuction(null);
        } catch (err: unknown) {
            console.error(err);
            setError(errorMessage(err, "Failed to delete auction"));
            setPendingAuction(null);
        } finally {
            setDeletingAuctionId(null);
        }
    };

    return (
        <div className="p-10">
            <h1 className="text-3xl font-bold mb-8">
                Auctions
            </h1>

            {error && (
                <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            )}
            {success && (
                <div role="status" className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
                    {success}
                </div>
            )}

            {loading && <p className="mb-5 text-sm text-gray-500">Loading auctions…</p>}

            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">

                {auctions.map((auction) => (

                    <div
                        key={auction.id}
                        className="overflow-hidden rounded-2xl border border-gray-200 bg-white"
                    >
                        <Link
                            href={`/admin/auctions/${auction.id}`}
                            className="block hover:shadow-lg transition-shadow"
                        >
                        <div className="overflow-hidden">

                            {/* Auction image */}

                            <div className="relative">
                                {(() => {
                                    const listingImages =
                                        auction.listing?.images ||
                                        auction.listing?.listingimage ||
                                        [];

                                    const firstImage = listingImages[0];
                                    const imageUrl = typeof firstImage === "string"
                                        ? firstImage
                                        : firstImage?.imageUrl || null;

                                    return imageUrl ? (
                                        <img
                                            src={imageUrl}
                                            alt={
                                                auction.listing
                                                    ?.title || "Auction"
                                            }
                                            className="w-full h-52 object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-52 bg-gray-100 flex items-center justify-center text-gray-400">
                                            No image
                                        </div>
                                    );
                                })()}

                                {/* Approval status */}

                                <span
                                    className={`absolute top-4 right-4 px-3 py-1 rounded-full text-sm font-semibold ${auction.listing?.isApproved
                                        ? "bg-green-100 text-green-700"
                                        : "bg-yellow-100 text-yellow-700"
                                        }`}
                                >
                                    {auction.listing?.isApproved
                                        ? "Approved"
                                        : "Pending Review"}
                                </span>
                            </div>
                            {/* Auction information */}
                            <div className="p-5">

                                <p className="text-sm text-gray-500 mb-2">

                                    {
                                        auction.listing
                                            ?.category?.name
                                    }

                                </p>

                                <h2 className="text-xl font-bold">

                                    {
                                        auction.listing
                                            ?.title
                                    }

                                </h2>

                                <div className="grid grid-cols-2 gap-4 mt-5">

                                    <div>

                                        <p className="text-sm text-gray-500">

                                            Starting Bid

                                        </p>

                                        <p className="font-bold">

                                            ₦
                                            {Number(
                                                auction.startingBid
                                            ).toLocaleString()}

                                        </p>

                                    </div>

                                    <div>

                                        <p className="text-sm text-gray-500">

                                            Current Bid

                                        </p>

                                        <p className="font-bold">

                                            ₦
                                            {Number(
                                                auction.currentBid
                                            ).toLocaleString()}

                                        </p>

                                    </div>

                                </div>

                                <div className="border-t mt-5 pt-4">

                                    <p className="text-sm text-gray-500">

                                        Seller

                                    </p>

                                    <p className="font-semibold">

                                        {
                                            auction.listing?.seller?.name ||
                                            auction.listing?.user?.name ||
                                            "—"
                                        }

                                    </p>

                                </div>

                                <div className="mt-5 flex items-center justify-between">

                                    <span className="text-sm font-semibold text-blue-600">

                                        Review Auction →

                                    </span>

                                </div>

                            </div>

                        </div>
                        </Link>
                        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
                            <span className="text-xs text-gray-500">
                                Auction ID #{auction.id}
                            </span>
                            <button
                                type="button"
                                onClick={() => {
                                    setError("");
                                    setSuccess("");
                                    setPendingAuction(auction);
                                }}
                                disabled={deletingAuctionId === auction.id}
                                className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {deletingAuctionId === auction.id
                                    ? "Deleting…"
                                    : "Delete auction"}
                            </button>
                        </div>
                        {pendingAuction && (
                            <DeleteConfirmationDialog
                                title="Delete this auction?"
                                description={`"${pendingAuction.listing?.title || `Auction #${pendingAuction.id}`}" and its listing, bids, images, and related records will be permanently deleted. This action cannot be undone.`}
                                isBusy={deletingAuctionId === pendingAuction.id}
                                onConfirm={deleteAuction}
                                onCancel={() => setPendingAuction(null)}
                            />
                        )}
                    </div>

                ))}

            </div>
        </div>
    );
}