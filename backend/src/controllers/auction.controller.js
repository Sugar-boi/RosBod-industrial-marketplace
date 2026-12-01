const { query, transaction } = require("../lib/db");

const formatAuction = (auction) => {
    if (!auction) return auction;
    const bids = auction.bid || auction.bids || [];
    let listing = auction.listing || null;
    if (listing) {
        listing = {
            ...listing,
            seller: listing.user || listing.seller || null,
            images: listing.listingimage || listing.images || [],
        };
        delete listing.user;
        delete listing.listingimage;
    }
    return { ...auction, bid: undefined, bids, listing };
};

const createAuction = async (req, res) => {
    try {
        const { rows: users } = await query(`SELECT * FROM "User" WHERE "id" = $1`, [req.user.userId]);
        const user = users[0];
        if (!user) return res.status(401).json({ message: "Unauthorized" });
        if (user.role === "SELLER" && !user.isApproved) {
            return res.status(403).json({ message: "Your seller account is pending approval. You cannot create an auction yet." });
        }

        const sellerId = req.user.userId;
        const { auctionMode, listingId, title, description, price, categoryId, images, startingBid,
            reservePrice, buyNowPrice, minimumIncrement, startDate, endDate, inspectionState,
            inspectionCity, inspectionAddress, inspectionDate, paymentTerms, terms } = req.body;

        const result = await transaction(async (client) => {
            let listing;
            if (auctionMode === "existing") {
                const listingResult = await client.query(`SELECT * FROM "Listing" WHERE "id" = $1`, [Number(listingId)]);
                listing = listingResult.rows[0];
                if (!listing) return { error: 404, body: { message: "Listing not found" } };
                if (listing.sellerId !== sellerId) return { error: 403, body: { message: "This listing doesn't belong to you." } };
                if (listing.isAuction) return { error: 400, body: { message: "This listing is already an auction." } };
            } else if (auctionMode === "new") {
                if (!title || !description || !price || !categoryId) {
                    return { error: 400, body: { message: "New listing details are incomplete." } };
                }
                const listingResult = await client.query(
                    `INSERT INTO "Listing" ("title","description","price","categoryId","sellerId","isAuction","isApproved","status")
                     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
                    [title, description, Number(price), Number(categoryId), sellerId, true, false, "PENDING"]
                );
                listing = listingResult.rows[0];
                for (const imageUrl of (images || [])) {
                    await client.query(
                        `INSERT INTO "ListingImage" ("imageUrl","listingId") VALUES ($1,$2)`,
                        [imageUrl, listing.id]
                    );
                }
            } else {
                return { error: 400, body: { message: "Invalid auction mode or listing data." } };
            }

            const now = new Date();
            const auctionResult = await client.query(
                `INSERT INTO "Auction"
                 ("listingId","startingBid","currentBid","reservePrice","buyNowPrice","minimumIncrement",
                  "startDate","endDate","inspectionState","inspectionCity","inspectionAddress","inspectionDate",
                  "paymentTerms","terms","updatedAt")
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15) RETURNING *`,
                [listing.id, Number(startingBid), Number(startingBid),
                 reservePrice ? Number(reservePrice) : null, buyNowPrice ? Number(buyNowPrice) : null,
                 Number(minimumIncrement), new Date(startDate), new Date(endDate),
                 inspectionState, inspectionCity, inspectionAddress,
                 inspectionDate ? new Date(inspectionDate) : null, paymentTerms, terms, now]
            );
            if (auctionMode === "existing") {
                await client.query(
                    `UPDATE "Listing" SET "isAuction"=$1,"status"=$2,"isApproved"=$3,"rejectReason"=$4 WHERE "id"=$5`,
                    [true, "PENDING", false, null, listing.id]
                );
            }
            return { auction: auctionResult.rows[0] };
        });

        if (result.error) return res.status(result.error).json(result.body);
        res.status(201).json({ message: "Auction submitted for admin approval.", auction: result.auction });
    } catch (error) {
        console.error("CREATE AUCTION ERROR:", error);
        res.status(500).json({ message: "Server Error", error: error.message, code: error.code || null });
    }
};

const placeBid = async (req, res) => {
    try {
        const auctionId = Number(req.params.id);
        const bidderId = req.user.userId;
        const bidAmount = Number(req.body.amount);

        const result = await transaction(async (client) => {
            const auctionResult = await client.query(`
                SELECT a.*, to_jsonb(l) AS "listing"
                FROM "Auction" a JOIN "Listing" l ON l."id" = a."listingId"
                WHERE a."id" = $1 FOR UPDATE OF a
            `, [auctionId]);
            const auction = auctionResult.rows[0];
            if (!auction) return { error: 404, body: { message: "Auction not found" } };
            const listing = auction.listing;
            if (listing.sellerId === bidderId) return { error: 403, body: { message: "You cannot bid on your own auction." } };
            if (new Date() < auction.startDate) return { error: 400, body: { message: "Auction has not started yet." } };
            if (new Date() > auction.endDate) return { error: 400, body: { message: "Auction has ended" } };
            if (auction.status !== "LIVE") return { error: 400, body: { message: "Auction is not currently live." } };

            const minimumAllowed = auction.currentBid + auction.minimumIncrement;
            if (bidAmount < minimumAllowed) return { error: 400, body: { message: `Minimum bid is ${minimumAllowed.toLocaleString()}` } };

            const previousResult = await client.query(
                `SELECT * FROM "Bid" WHERE "auctionId" = $1 ORDER BY "amount" DESC LIMIT 1`,
                [auctionId]
            );
            const previousHighestBid = previousResult.rows[0];
            const bidResult = await client.query(
                `INSERT INTO "Bid" ("amount","auctionId","userId") VALUES ($1,$2,$3) RETURNING *`,
                [bidAmount, auctionId, bidderId]
            );
            await client.query(`UPDATE "Auction" SET "currentBid"=$1,"updatedAt"=$2 WHERE "id"=$3`,
                [bidAmount, new Date(), auctionId]);
            await client.query(
                `INSERT INTO "Notification" ("userId","listingId","auctionId","type","message")
                 VALUES ($1,$2,$3,$4,$5)`,
                [listing.sellerId, listing.id, auction.id, "NEW_BID", `A new bid has been placed on "${listing.title}".`]
            );
            if (previousHighestBid && previousHighestBid.userId !== bidderId) {
                await client.query(
                    `INSERT INTO "Notification" ("userId","listingId","auctionId","type","message")
                     VALUES ($1,$2,$3,$4,$5)`,
                    [previousHighestBid.userId, listing.id, auction.id, "OUTBID", `You've been outbid on "${listing.title}".`]
                );
            }
            return { bid: bidResult.rows[0] };
        });
        if (result.error) return res.status(result.error).json(result.body);
        res.status(201).json(result.bid);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getAuction = async (req, res) => {
    try {
        const auctionId = Number(req.params.id);
        const { rows } = await query(`
            SELECT a.*,
                   jsonb_build_object(
                     'id',l."id",'title',l."title",'description',l."description",'price',l."price",
                     'isAuction',l."isAuction",'sellerId',l."sellerId",'categoryId',l."categoryId",
                     'isApproved',l."isApproved",'createdAt',l."createdAt",'rejectReason',l."rejectReason",
                     'status',l."status",'isSold',l."isSold",'soldAt',l."soldAt",
                     'listingimage',COALESCE((SELECT json_agg(i) FROM "ListingImage" i WHERE i."listingId"=l."id"),'[]'::json),
                     'user',to_jsonb(u),'category',to_jsonb(c)
                   ) AS "listing",
                   COALESCE((SELECT json_agg(
                       jsonb_build_object('id',b."id",'amount',b."amount",'auctionId',b."auctionId",'createdAt',b."createdAt",'userId',b."userId",'user',to_jsonb(bu))
                       ORDER BY b."amount" DESC
                   ) FROM "Bid" b JOIN "User" bu ON bu."id"=b."userId" WHERE b."auctionId"=a."id"),'[]'::json) AS "bid"
            FROM "Auction" a JOIN "Listing" l ON l."id"=a."listingId"
            JOIN "User" u ON u."id"=l."sellerId" JOIN "Category" c ON c."id"=l."categoryId"
            WHERE a."id"=$1
        `, [auctionId]);
        if (!rows[0]) return res.status(404).json({ message: "Auction not found" });
        res.json(formatAuction(rows[0]));
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error" });
    }
};

const getAuctions = async (req, res) => {
    try {
        const { rows } = await query(`
            SELECT a.*,
                   jsonb_build_object(
                     'id',l."id",'title',l."title",'description',l."description",'price',l."price",
                     'isAuction',l."isAuction",'sellerId',l."sellerId",'categoryId',l."categoryId",
                     'isApproved',l."isApproved",'createdAt',l."createdAt",'rejectReason',l."rejectReason",
                     'status',l."status",'isSold',l."isSold",'soldAt',l."soldAt",
                     'listingimage',COALESCE((SELECT json_agg(i) FROM "ListingImage" i WHERE i."listingId"=l."id"),'[]'::json),
                     'category',to_jsonb(c),'user',to_jsonb(u)
                   ) AS "listing"
            FROM "Auction" a JOIN "Listing" l ON l."id"=a."listingId"
            JOIN "User" u ON u."id"=l."sellerId" JOIN "Category" c ON c."id"=l."categoryId"
            WHERE l."isApproved"=$1 AND l."status"=$2
            ORDER BY a."createdAt" DESC
        `, [true, "APPROVED"]);
        res.json(rows.map(formatAuction));
    } catch (err) {
        console.error(err);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = { createAuction, placeBid, getAuction, getAuctions };
