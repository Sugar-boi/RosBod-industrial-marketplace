const { query, transaction } = require("../lib/db");
const { sendMail } = require("../lib/mail");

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
        const { rows } = await query(`SELECT * FROM "User" WHERE "id" = $1`, [sellerId]);
        const seller = rows[0];
        if (!seller) return res.status(404).json({ message: "Seller not found" });

        await query(`UPDATE "User" SET "isApproved" = $1 WHERE "id" = $2`, [true, sellerId]);
        try {
            await sendMail({
                to: seller.email,
                subject: "Your Rosebod seller account is approved",
                html: `
                  <div style="font-family: Arial, sans-serif; max-width: 480px;">
                    <h2>You're approved${seller.name ? `, ${seller.name}` : ""}!</h2>
                    <p>Your seller account on Rosebod has been approved.</p>
                    <p>You can now create listings and auctions.</p>
                    <p><a href="${process.env.FRONTEND_URL || "http://localhost:3000"}/login">Sign in to get started</a></p>
                  </div>
                `,
            });
        } catch (mailErr) {
            console.error("Failed to send seller approval email:", mailErr);
        }
        res.json({ message: "Seller approved successfully" });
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

module.exports = { getPendingSellers, approveSeller, getPendingListings, getDashboardStats, approveListing, getAllUsers, getAllSellers, getAllListings, getAllAuctions, getAllBids, rejectListing };
