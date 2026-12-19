const { query, transaction } = require("../lib/db");
const { sendMail } = require("../lib/mail");
const { deleteListingRecords } = require("../services/listing-delete.service");

const escapeHtml = (value) =>
    String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
    })[character]);

const getLoginUrl = () => {
    const frontendOrigin = (process.env.FRONTEND_URL || "")
        .split(",")
        .map((origin) => origin.trim())
        .find(Boolean);

    if (!frontendOrigin) {
        throw new Error("Seller approval email requires FRONTEND_URL.");
    }

    const url = new URL(frontendOrigin);
    if (!["http:", "https:"].includes(url.protocol)) {
        throw new Error("FRONTEND_URL must use HTTP or HTTPS.");
    }

    return new URL("/login", url.origin).toString();
};

const sendSellerApprovalEmail = (seller) => {
    if (!seller.email) {
        throw new Error("Seller approval email requires a seller email address.");
    }

    const name = seller.name ? `, ${escapeHtml(seller.name)}` : "";
    const loginUrl = getLoginUrl();

    return sendMail({
        to: seller.email,
        subject: "Your Rosebod seller account is approved",
        html: `
          <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px 24px;color:#202226;">
            <h1 style="font-size:24px;">Your seller account is approved${name}!</h1>
            <p style="font-size:15px;line-height:1.6;">Your Rosebod seller account has been approved. You can now create listings and auctions.</p>
            <p style="margin:28px 0;">
              <a href="${escapeHtml(loginUrl)}" style="display:inline-block;padding:12px 20px;background:#ff9900;color:#202226;text-decoration:none;font-weight:bold;border-radius:6px;">Sign in to Rosebod</a>
            </p>
            <p style="font-size:13px;color:#666;">Rosebod Industrial Marketplace</p>
          </div>
        `,
        text: `Your Rosebod seller account is approved${seller.name ? `, ${seller.name}` : ""}!\n\nYou can now create listings and auctions.\n\nSign in to Rosebod: ${loginUrl}`,
    });
};

const formatListing = (listing) => {
    if (!listing) return listing;
    const { user, listingimage, ...rest } = listing;
    return { ...rest, seller: user, images: listingimage || [] };
};

const formatAuction = (auction) => {
    if (!auction) return auction;
    const { bid, ...rest } = auction;
    return { ...rest, bids: bid || [] };
};

const getPendingSellers = async (req, res) => {
    try {
        const { rows } = await query(
            `SELECT * FROM "User" WHERE "role" = $1::"user_role" AND "isApproved" = $2`,
            ["SELLER", false]
        );
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const approveSeller = async (req, res) => {
    try {
        const sellerId = Number(req.params.id);
        if (!Number.isInteger(sellerId) || sellerId <= 0) {
            return res.status(400).json({ message: "Invalid seller ID" });
        }

        const { rows } = await query(
            `SELECT * FROM "User" WHERE "id" = $1 AND "role" = $2::"user_role"`,
            [sellerId, "SELLER"]
        );
        const seller = rows[0];
        if (!seller) return res.status(404).json({ message: "Seller not found" });

        await query(
            `UPDATE "User" SET "isApproved" = $1 WHERE "id" = $2`,
            [true, sellerId]
        );

        try {
            await sendSellerApprovalEmail(seller);
        } catch (mailErr) {
            console.error("Failed to send seller approval email:", mailErr);
            return res.json({
                message:
                    "Seller approved, but the notification email could not be sent. Check the backend email settings, then resend it from the Sellers page.",
                emailSent: false,
            });
        }

        res.json({
            message: "Seller approved and notification email sent.",
            emailSent: true,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const resendSellerApprovalEmail = async (req, res) => {
    try {
        const sellerId = Number(req.params.id);
        if (!Number.isInteger(sellerId) || sellerId <= 0) {
            return res.status(400).json({ message: "Invalid seller ID" });
        }

        const { rows } = await query(
            `SELECT * FROM "User"
             WHERE "id" = $1 AND "role" = $2::"user_role" AND "isApproved" = $3`,
            [sellerId, "SELLER", true]
        );
        const seller = rows[0];
        if (!seller) {
            return res.status(404).json({
                message: "Approved seller not found",
            });
        }

        try {
            await sendSellerApprovalEmail(seller);
            return res.json({
                message: "Approval email sent.",
                emailSent: true,
            });
        } catch (mailError) {
            console.error("Failed to resend seller approval email:", mailError);
            return res.status(503).json({
                message:
                    "Approval email could not be sent. Check the backend email settings and try again.",
            });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getPendingListings = async (req, res) => {
    try {
        const { rows } = await query(`
            SELECT l.*,
                   to_jsonb(u) AS "user",
                   to_jsonb(c) AS "category",
                   COALESCE((SELECT json_agg(i) FROM "ListingImage" i WHERE i."listingId" = l."id"), '[]'::json) AS "listingimage",
                   (SELECT to_jsonb(a) FROM "Auction" a WHERE a."listingId" = l."id") AS "auction"
            FROM "Listing" l
            JOIN "User" u ON u."id" = l."sellerId"
            JOIN "Category" c ON c."id" = l."categoryId"
            WHERE l."status" = $1 OR (l."isApproved" = $2 AND l."status" <> $3)
            ORDER BY l."createdAt" DESC
        `, ["PENDING", false, "REJECTED"]);
        res.json(rows.map(formatListing));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getAllUsers = async (req, res) => {
    try {
        const { rows } = await query(`
            SELECT "id", "name", "email", "phone", "whatsapp", "companyName",
                   "location", "about", "role", "isApproved", "createdAt"
            FROM "User" ORDER BY "createdAt" DESC
        `);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const approveListing = async (req, res) => {
    try {
        const listingId = Number(req.params.id);
        const listing = await transaction(async (client) => {
            const result = await client.query(
                `UPDATE "Listing" SET "isApproved" = $1, "status" = $2 WHERE "id" = $3 RETURNING *`,
                [true, "APPROVED", listingId]
            );
            const row = result.rows[0];
            if (row) {
                await client.query(
                    `INSERT INTO "Notification" ("userId", "listingId", "message", "type")
                     VALUES ($1, $2, $3, $4)`,
                    [row.sellerId, row.id, `${row.title} has been approved`, "LISTING_APPROVED"]
                );
            }
            return row;
        });
        res.json({ message: "Listing approved", listing });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getDashboardStats = async (req, res) => {
    try {
        const now = new Date();
        const counts = await Promise.all([
            query(`SELECT COUNT(*)::int AS "count" FROM "User"`),
            query(`SELECT COUNT(*)::int AS "count" FROM "User" WHERE "role" = $1::"user_role"`, ["SELLER"]),
            query(`SELECT COUNT(*)::int AS "count" FROM "User" WHERE "role" = $1::"user_role" AND "isApproved" = $2`, ["SELLER", false]),
            query(`SELECT COUNT(*)::int AS "count" FROM "Listing"`),
            query(`SELECT COUNT(*)::int AS "count" FROM "Listing" WHERE "status" = $1`, ["APPROVED"]),
            query(`SELECT COUNT(*)::int AS "count" FROM "Listing" WHERE "status" = $1`, ["PENDING"]),
            query(`SELECT COUNT(*)::int AS "count" FROM "Listing" WHERE "status" = $1`, ["REJECTED"]),
            query(`SELECT COUNT(*)::int AS "count" FROM "Auction"`),
            query(`SELECT COUNT(*)::int AS "count" FROM "Auction" WHERE "endDate" > $1`, [now]),
            query(`SELECT COUNT(*)::int AS "count" FROM "Auction" WHERE "endDate" < $1`, [now]),
            query(`SELECT COUNT(*)::int AS "count" FROM "Bid"`),
        ]);
        res.json({
            totalUsers: counts[0].rows[0].count,
            totalSellers: counts[1].rows[0].count,
            pendingSellers: counts[2].rows[0].count,
            totalListings: counts[3].rows[0].count,
            approvedListings: counts[4].rows[0].count,
            pendingListings: counts[5].rows[0].count,
            rejectedListings: counts[6].rows[0].count,
            totalAuctions: counts[7].rows[0].count,
            activeAuctions: counts[8].rows[0].count,
            endedAuctions: counts[9].rows[0].count,
            totalBids: counts[10].rows[0].count,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getAllSellers = async (req, res) => {
    try {
        const { rows } = await query(`
            SELECT u.*, COALESCE((SELECT json_agg(l) FROM "Listing" l WHERE l."sellerId" = u."id"), '[]'::json) AS "listing"
            FROM "User" u WHERE u."role" = $1::"user_role"
            ORDER BY u."createdAt" DESC
        `, ["SELLER"]);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getAllListings = async (req, res) => {
    try {
        const { rows } = await query(`
            SELECT l.*, to_jsonb(u) AS "user", to_jsonb(c) AS "category",
                   COALESCE((SELECT json_agg(i) FROM "ListingImage" i WHERE i."listingId" = l."id"), '[]'::json) AS "listingimage"
            FROM "Listing" l
            JOIN "User" u ON u."id" = l."sellerId"
            JOIN "Category" c ON c."id" = l."categoryId"
            ORDER BY l."createdAt" DESC
        `);
        res.json(rows.map(formatListing));
    } catch (error) {
        console.error("GET ALL LISTINGS ERROR:", error);
        res.status(500).json({ message: "Server Error", error: error.message });
    }
};

const getAllAuctions = async (req, res) => {
    try {
        const { rows } = await query(`
            SELECT a.*,
                   jsonb_build_object(
                     'id', l."id", 'title', l."title", 'description', l."description", 'price', l."price",
                     'isAuction', l."isAuction", 'sellerId', l."sellerId", 'categoryId', l."categoryId",
                     'isApproved', l."isApproved", 'createdAt', l."createdAt", 'rejectReason', l."rejectReason",
                     'status', l."status", 'isSold', l."isSold", 'soldAt', l."soldAt",
                     'listingimage', COALESCE((SELECT json_agg(i) FROM "ListingImage" i WHERE i."listingId" = l."id"), '[]'::json),
                     'category', to_jsonb(c), 'user', to_jsonb(u)
                   ) AS "listing",
                   COALESCE((SELECT json_agg(b ORDER BY b."amount" DESC) FROM "Bid" b WHERE b."auctionId" = a."id"), '[]'::json) AS "bid"
            FROM "Auction" a
            JOIN "Listing" l ON l."id" = a."listingId"
            JOIN "Category" c ON c."id" = l."categoryId"
            JOIN "User" u ON u."id" = l."sellerId"
            ORDER BY a."endDate" DESC
        `);
        res.json(rows.map(formatAuction));
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
};

const deleteAdminListing = async (req, res) => {
    const listingId = Number(req.params.id);
    if (!Number.isInteger(listingId) || listingId <= 0) {
        return res.status(400).json({ message: "Invalid listing ID" });
    }

    try {
        const deleted = await transaction(async (client) => {
            const result = await client.query(
                `SELECT "id" FROM "Listing" WHERE "id"=$1 FOR UPDATE`,
                [listingId],
            );
            if (!result.rows[0]) return false;

            await deleteListingRecords(client, listingId);
            return true;
        });

        if (!deleted) {
            return res.status(404).json({ message: "Listing not found" });
        }
        return res.json({ message: "Listing deleted successfully" });
    } catch (error) {
        console.error("ADMIN DELETE LISTING ERROR:", error);
        return res.status(500).json({ message: "Server Error" });
    }
};

const deleteAdminAuction = async (req, res) => {
    const auctionId = Number(req.params.id);
    if (!Number.isInteger(auctionId) || auctionId <= 0) {
        return res.status(400).json({ message: "Invalid auction ID" });
    }

    try {
        const deleted = await transaction(async (client) => {
            const result = await client.query(
                `SELECT "listingId" FROM "Auction" WHERE "id"=$1 FOR UPDATE`,
                [auctionId],
            );
            const auction = result.rows[0];
            if (!auction) return false;

            await deleteListingRecords(client, auction.listingId);
            return true;
        });

        if (!deleted) {
            return res.status(404).json({ message: "Auction not found" });
        }
        return res.json({
            message: "Auction and its listing were deleted successfully",
        });
    } catch (error) {
        console.error("ADMIN DELETE AUCTION ERROR:", error);
        return res.status(500).json({ message: "Server Error" });
    }
};

const getAllBids = async (req, res) => {
    try {
        const { rows } = await query(`
            SELECT b.*, to_jsonb(u) AS "user",
                   jsonb_build_object(
                     'id', a."id", 'listingId', a."listingId", 'startingBid', a."startingBid",
                     'currentBid', a."currentBid", 'endDate', a."endDate", 'status', a."status",
                     'listing', to_jsonb(l)
                   ) AS "auction"
            FROM "Bid" b
            JOIN "User" u ON u."id" = b."userId"
            JOIN "Auction" a ON a."id" = b."auctionId"
            JOIN "Listing" l ON l."id" = a."listingId"
            ORDER BY b."createdAt" DESC
        `);
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const rejectListing = async (req, res) => {
    try {
        const listingId = Number(req.params.id);
        const { rejectReason } = req.body;
        const listing = await transaction(async (client) => {
            const result = await client.query(
                `UPDATE "Listing" SET "status" = $1, "rejectReason" = $2, "isApproved" = $3 WHERE "id" = $4 RETURNING *`,
                ["REJECTED", rejectReason, false, listingId]
            );
            const row = result.rows[0];
            if (row) {
                await client.query(
                    `INSERT INTO "Notification" ("userId", "listingId", "message", "type")
                     VALUES ($1, $2, $3, $4)`,
                    [row.sellerId, row.id, `${row.title} was rejected. Reason: ${rejectReason}`, "LISTING_REJECTED"]
                );
            }
            return row;
        });
        res.json({ message: "Listing rejected", listing });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = {
    getPendingSellers,
    approveSeller,
    resendSellerApprovalEmail,
    getPendingListings,
    getDashboardStats,
    approveListing,
    getAllUsers,
    getAllSellers,
    getAllListings,
    getAllAuctions,
    getAllBids,
    rejectListing,
    deleteAdminListing,
    deleteAdminAuction,
};
