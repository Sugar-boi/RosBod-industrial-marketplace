const { transaction } = require("../lib/db");

const settleExpiredAuctions = async () => {
    try {
        const now = new Date();
        const result = await transaction(async (client) => {
            const liveResult = await client.query(
                `UPDATE "Auction" SET "status" = $1::"auction_status", "updatedAt" = $2
                 WHERE "status" = $3::"auction_status" AND "startDate" <= $2`,
                ["LIVE", now, "SCHEDULED"]
            );

            const expiredResult = await client.query(`
                SELECT a.*, to_jsonb(l) AS "listing",
                       (SELECT to_jsonb(b)
                        FROM "Bid" b
                        WHERE b."auctionId" = a."id"
                        ORDER BY b."amount" DESC
                        LIMIT 1) AS "winningBid"
                FROM "Auction" a
                JOIN "Listing" l ON l."id" = a."listingId"
                WHERE a."endDate" < $1 AND a."status" = $2::"auction_status"
                FOR UPDATE OF a
            `, [now, "LIVE"]);

            for (const auction of expiredResult.rows) {
                const winningBid = auction.winningBid;
                await client.query(
                    `UPDATE "Auction"
                     SET "status" = $1::"auction_status", "winnerId" = $2, "currentBid" = $3, "updatedAt" = $4
                     WHERE "id" = $5`,
                    [winningBid ? "SOLD" : "ENDED", winningBid ? winningBid.userId : null,
                     winningBid ? winningBid.amount : auction.currentBid, now, auction.id]
                );

                if (!winningBid) {
                    await client.query(
                        `INSERT INTO "Notification" ("userId","listingId","auctionId","type","message")
                         VALUES ($1,$2,$3,$4,$5)`,
                        [auction.listing.sellerId, auction.listing.id, auction.id, "NO_BIDS",
                         `Your auction "${auction.listing.title}" ended without receiving any bids.`]
                    );
                    continue;
                }

                await client.query(
                    `UPDATE "Listing" SET "isSold" = $1, "soldAt" = $2 WHERE "id" = $3`,
                    [true, now, auction.listing.id]
                );
                await client.query(
                    `INSERT INTO "Notification" ("userId","listingId","auctionId","type","message")
                     VALUES ($1,$2,$3,$4,$5)`,
                    [winningBid.userId, auction.listing.id, auction.id, "AUCTION_WON",
                     `Congratulations! You won the auction for "${auction.listing.title}".`]
                );
                await client.query(
                    `INSERT INTO "Notification" ("userId","listingId","auctionId","type","message")
                     VALUES ($1,$2,$3,$4,$5)`,
                    [auction.listing.sellerId, auction.listing.id, auction.id, "AUCTION_ENDED",
                     `Your auction "${auction.listing.title}" has ended.`]
                );
            }
            return { liveCount: liveResult.rowCount, expiredCount: expiredResult.rowCount };
        });

        if (result.liveCount > 0) console.log(`Moved ${result.liveCount} auction(s) from SCHEDULED → LIVE`);
        if (result.expiredCount > 0) console.log(`Processed ${result.expiredCount} expired auction(s)`);
    } catch (error) {
        console.error("Auction Settlement Error:", error);
    }
};

module.exports = settleExpiredAuctions;
