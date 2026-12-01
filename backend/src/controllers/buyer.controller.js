const { query } = require("../lib/db");

const getBuyerDashboard = async (req, res) => {
    try {
        const userId = req.user.userId;

        console.log("===== BUYER DASHBOARD DEBUG =====");
        console.log("JWT userId:", userId, typeof userId);

        const allWon = (await query(
            `SELECT jsonb_build_object(
                'id', a."id",
                'winnerId', a."winnerId",
                'status', a."status",
                'listing', jsonb_build_object('title', l."title")
             ) AS auction
             FROM "Auction" a
             JOIN "Listing" l ON l."id" = a."listingId"
             WHERE a."winnerId" IS NOT NULL`,
            []
        )).rows.map((row) => row.auction);
        console.log("All auctions with winner:", allWon);

        const wonAuctionsResult = await query(
            'SELECT COUNT(*) FROM "Auction" WHERE "winnerId" = $1',
            [userId]
        );
        const wonAuctions = Number(wonAuctionsResult.rows[0].count);
        console.log("Count for this userId:", wonAuctions);

        const wonAuctionsNumResult = await query(
            'SELECT COUNT(*) FROM "Auction" WHERE "winnerId" = $1',
            [Number(userId)]
        );
        const wonAuctionsNum = Number(wonAuctionsNumResult.rows[0].count);
        console.log("Count with Number(userId):", wonAuctionsNum);

        const [savedResult, activeBidsResult, notificationsResult] =
            await Promise.all([
                query('SELECT COUNT(*) FROM "Favorite" WHERE "userId" = $1', [userId]),
                query(
                    `SELECT COUNT(DISTINCT b."auctionId")
                     FROM "Bid" b
                     JOIN "Auction" a ON a."id" = b."auctionId"
                     WHERE b."userId" = $1 AND a."status" = $2`,
                    [userId, "LIVE"]
                ),
                query(
                    'SELECT COUNT(*) FROM "Notification" WHERE "userId" = $1 AND "isRead" = $2',
                    [userId, false]
                ),
            ]);

        const saved = Number(savedResult.rows[0].count);
        const activeBids = Number(activeBidsResult.rows[0].count);
        const notifications = Number(notificationsResult.rows[0].count);

        res.json({
            saved,
            activeBids,
            wonAuctions: wonAuctions || wonAuctionsNum,
            notifications,
            debug: {
                jwtUserId: userId,
                allWonAuctions: allWon,
            },
        });
    } catch (error) {
        console.error("BUYER DASHBOARD ERROR:", error);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = {
    getBuyerDashboard,
};
