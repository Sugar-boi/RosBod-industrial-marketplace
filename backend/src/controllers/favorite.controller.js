const { query, transaction } = require("../lib/db");

const toggleFavorite = async (req, res) => {
    try {
        const userId = req.user.userId;
        const listingId = Number(req.params.id);

        const favorited = await transaction(async (client) => {
            await client.query(
                "SELECT pg_advisory_xact_lock($1::integer, $2::integer)",
                [userId, listingId]
            );
            const existing = (await client.query(
                'SELECT "id" FROM "Favorite" WHERE "userId" = $1 AND "listingId" = $2',
                [userId, listingId]
            )).rows[0];

            if (existing) {
                await client.query('DELETE FROM "Favorite" WHERE "id" = $1', [
                    existing.id,
                ]);
                return false;
            }

            await client.query(
                'INSERT INTO "Favorite" ("userId", "listingId") VALUES ($1, $2)',
                [userId, listingId]
            );
            return true;
        });

        res.json({
            favorited,
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server Error",
        });
    }
};

const getMyFavorites = async (req, res) => {
    try {
        const favorites = (await query(
            `SELECT to_jsonb(f) || jsonb_build_object(
                'listing',
                to_jsonb(l) || jsonb_build_object(
                    'listingimage', COALESCE(images.items, '[]'::jsonb),
                    'category', to_jsonb(c) || jsonb_build_object('category', to_jsonb(parent)),
                    'user', jsonb_build_object(
                        'id', seller."id",
                        'name', seller."name",
                        'isApproved', seller."isApproved"
                    ),
                    'auction', to_jsonb(a)
                )
             ) AS favorite
             FROM "Favorite" f
             JOIN "Listing" l ON l."id" = f."listingId"
             JOIN "Category" c ON c."id" = l."categoryId"
             LEFT JOIN "Category" parent ON parent."id" = c."parentId"
             JOIN "User" seller ON seller."id" = l."sellerId"
             LEFT JOIN "Auction" a ON a."listingId" = l."id"
             LEFT JOIN LATERAL (
                SELECT jsonb_agg(to_jsonb(li)) AS items
                FROM "ListingImage" li
                WHERE li."listingId" = l."id"
             ) images ON true
             WHERE f."userId" = $1
             ORDER BY f."createdAt" DESC`,
            [req.user.userId]
        )).rows.map((row) => row.favorite);

        // Convert the database relation names to the frontend's expected shape.
        const formattedFavorites = favorites.map((favorite) => ({
            ...favorite,

            listing: {
                ...favorite.listing,

                images: favorite.listing.listingimage,

                seller: favorite.listing.user,

                listingimage: undefined,
                user: undefined,
            },
        }));

        res.json(formattedFavorites);

    } catch (error) {
        console.error("GET MY FAVORITES ERROR:", error);

        res.status(500).json({
            message: "Server Error",
        });
    }
};

const checkFavorite = async (req, res) => {
    try {
        const userId = req.user.userId;
        const listingId = Number(req.params.id);

        const existing = await query(
            'SELECT 1 FROM "Favorite" WHERE "userId" = $1 AND "listingId" = $2 LIMIT 1',
            [userId, listingId]
        );

        res.json({
            favorited: existing.rowCount > 0,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = {
    toggleFavorite,
    getMyFavorites,
    checkFavorite,
};