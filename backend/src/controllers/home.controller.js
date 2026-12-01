const { query } = require("../lib/db");

const getHomeStats = async (req, res) => {
    try {
        const [listingResult, sellerResult, auctionResult, categoryResult] =
            await Promise.all([
                query('SELECT COUNT(*) FROM "Listing" WHERE "status" = $1', ["APPROVED"]),
                query(
                    'SELECT COUNT(*) FROM "User" WHERE "role" = $1 AND "isApproved" = $2',
                    ["SELLER", true]
                ),
                query('SELECT COUNT(*) FROM "Auction" WHERE "endDate" > $1', [new Date()]),
                query('SELECT COUNT(*) FROM "Category"'),
            ]);
        const listings = Number(listingResult.rows[0].count);
        const sellers = Number(sellerResult.rows[0].count);
        const auctions = Number(auctionResult.rows[0].count);
        const categories = Number(categoryResult.rows[0].count);

        res.json({
            listings,
            sellers,
            auctions,
            categories,
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server Error",
        });
    }
};

module.exports = {
    getHomeStats,
};