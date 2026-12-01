const { query, transaction } = require("../lib/db");

const toFloat = (v) => v === "" || v === null || v === undefined || Number.isNaN(Number(v)) ? null : Number(v);
const toInt = (v) => { const n = toFloat(v); return n === null ? null : Math.trunc(n); };

const formatAuction = (auction) => {
    if (!auction) return auction;
    const listing = auction.listing ? {
        ...auction.listing,
        seller: auction.listing.user || auction.listing.seller || null,
        images: auction.listing.listingimage || auction.listing.images || [],
    } : null;
    if (listing) { delete listing.user; delete listing.listingimage; }
    return { ...auction, listing, bids: auction.bid || auction.bids || [], bid: undefined };
};

const getSellerStats = async (req, res) => {
    try {
        const sellerId = req.user.userId;
        const results = await Promise.all([
            query(`SELECT COUNT(*)::int AS "count" FROM "Listing" WHERE "sellerId"=$1 AND "isSold"=$2 AND "isApproved"=$3`, [sellerId, false, true]),
            query(`SELECT COUNT(*)::int AS "count" FROM "Listing" WHERE "sellerId"=$1 AND "isSold"=$2`, [sellerId, true]),
            query(`SELECT COUNT(*)::int AS "count" FROM "Listing" WHERE "sellerId"=$1 AND "status"=$2`, [sellerId, "PENDING"]),
            query(`SELECT COUNT(*)::int AS "count" FROM "Auction" a JOIN "Listing" l ON l."id"=a."listingId" WHERE l."sellerId"=$1`, [sellerId]),
            query(`SELECT COUNT(*)::int AS "count" FROM "Review" WHERE "sellerId"=$1`, [sellerId]),
        ]);
        res.json({
            activeListings: results[0].rows[0].count,
            soldListings: results[1].rows[0].count,
            pendingListings: results[2].rows[0].count,
            activeAuctions: results[3].rows[0].count,
            reviewsReceived: results[4].rows[0].count,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const listingJsonSelect = `
    l.*,
    to_jsonb(c) AS "category",
    COALESCE((SELECT json_agg(i) FROM "ListingImage" i WHERE i."listingId"=l."id"),'[]'::json) AS "listingimage",
    (SELECT to_jsonb(a) FROM "Auction" a WHERE a."listingId"=l."id") AS "auction",
    (SELECT to_jsonb(e) FROM "EquipmentDetails" e WHERE e."listingId"=l."id") AS "equipmentDetails",
    (SELECT to_jsonb(p) FROM "PropertyDetails" p WHERE p."listingId"=l."id") AS "propertyDetails",
    (SELECT to_jsonb(q) FROM "QuarryDetails" q WHERE q."listingId"=l."id") AS "quarryDetails",
    (SELECT to_jsonb(s) FROM "SparePartDetails" s WHERE s."listingId"=l."id") AS "sparepartDetails"
`;

const getMyListings = async (req, res) => {
    try {
        const { rows } = await query(
            `SELECT ${listingJsonSelect} FROM "Listing" l JOIN "Category" c ON c."id"=l."categoryId"
             WHERE l."sellerId"=$1 ORDER BY l."createdAt" DESC`,
            [req.user.userId]
        );
        res.json(rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getMyListingById = async (req, res) => {
    try {
        const listingId = Number(req.params.id);
        const { rows } = await query(
            `SELECT ${listingJsonSelect} FROM "Listing" l JOIN "Category" c ON c."id"=l."categoryId"
             WHERE l."id"=$1 AND l."sellerId"=$2`,
            [listingId, req.user.userId]
        );
        if (!rows[0]) return res.status(404).json({ message: "Listing not found" });
        res.json(rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getSellerProfile = async (req, res) => {
    try {
        const sellerId = Number(req.params.id);
        const { rows } = await query(`
            SELECT u."id",u."name",u."email",u."companyName",u."location",u."phone",
                   u."whatsapp",u."about",u."createdAt",u."isApproved",
                   COALESCE((
                     SELECT json_agg(jsonb_build_object(
                       'id',l."id",'title',l."title",'description',l."description",'price',l."price",
                       'isAuction',l."isAuction",'sellerId',l."sellerId",'categoryId',l."categoryId",
                       'isApproved',l."isApproved",'createdAt',l."createdAt",'rejectReason',l."rejectReason",
                       'status',l."status",'isSold',l."isSold",'soldAt',l."soldAt",
                       'listingimage',COALESCE((SELECT json_agg(i) FROM "ListingImage" i WHERE i."listingId"=l."id"),'[]'::json),
                       'category',to_jsonb(c),'auction',(SELECT to_jsonb(a) FROM "Auction" a WHERE a."listingId"=l."id")
                     ))
                     FROM "Listing" l JOIN "Category" c ON c."id"=l."categoryId"
                     WHERE l."sellerId"=u."id" AND l."isApproved"=$2
                   ),'[]'::json) AS "listing"
            FROM "User" u WHERE u."id"=$1
        `, [sellerId, true]);
        if (!rows[0]) return res.status(404).json({ message: "Seller not found" });
        res.json(rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const deleteMyListing = async (req, res) => {
    try {
        const listingId = Number(req.params.id);
        const outcome = await transaction(async (client) => {
            const result = await client.query(`SELECT * FROM "Listing" WHERE "id"=$1`, [listingId]);
            const listing = result.rows[0];
            if (!listing) return { status: 404, body: { message: "Listing not found" } };
            if (listing.sellerId !== req.user.userId) return { status: 403, body: { message: "Unauthorized" } };

            await client.query(`DELETE FROM "ListingImage" WHERE "listingId"=$1`, [listingId]);
            await client.query(`DELETE FROM "Favorite" WHERE "listingId"=$1`, [listingId]);
            await client.query(`DELETE FROM "Review" WHERE "listingId"=$1`, [listingId]);
            await client.query(`DELETE FROM "Notification" WHERE "listingId"=$1`, [listingId]);
            await client.query(`DELETE FROM "EquipmentDetails" WHERE "listingId"=$1`, [listingId]);
            await client.query(`DELETE FROM "PropertyDetails" WHERE "listingId"=$1`, [listingId]);
            await client.query(`DELETE FROM "QuarryDetails" WHERE "listingId"=$1`, [listingId]);
            await client.query(`DELETE FROM "SparePartDetails" WHERE "listingId"=$1`, [listingId]);
            const auction = await client.query(`SELECT "id" FROM "Auction" WHERE "listingId"=$1`, [listingId]);
            if (auction.rows[0]) {
                await client.query(`DELETE FROM "Bid" WHERE "auctionId"=$1`, [auction.rows[0].id]);
                await client.query(`DELETE FROM "Auction" WHERE "id"=$1`, [auction.rows[0].id]);
            }
            await client.query(`DELETE FROM "Listing" WHERE "id"=$1`, [listingId]);
            return { status: 200 };
        });
        if (outcome.status !== 200) return res.status(outcome.status).json(outcome.body);
        res.json({ message: "Listing deleted successfully" });
    } catch (error) {
        console.error("DELETE ERROR:", error);
        res.status(500).json({ message: "Server Error" });
    }
};

const updateMyListing = async (req, res) => {
    try {
        const listingId = Number(req.params.id);
        const b = req.body;
        const outcome = await transaction(async (client) => {
            const result = await client.query(`SELECT * FROM "Listing" WHERE "id"=$1`, [listingId]);
            const listing = result.rows[0];
            if (!listing) return { status: 404, body: { message: "Listing not found" } };
            if (listing.sellerId !== req.user.userId) return { status: 403, body: { message: "Unauthorized" } };

            const {
                title, description, price, categoryId, images, isAuction,
                brand, model, year, hoursWorked, bucketCapacity, serialNumber, condition, locationState, city,
                mechanicalCondition, hydraulicCondition, plotSize, plotUnit, bedrooms, bathrooms, floors,
                parkingSpaces, warehouseSize, factorySize, powerSupply, officeSpace, titleDocument, roadAccess,
                propertyState, propertyCity, address, quarryType, reserveEstimate, productionCapacity, miningLicense,
                partName, partBrand, partModel, partNumber, quantity, partCondition, partState, partCity,
            } = b;

            const equipmentChanged = [brand,model,year,hoursWorked,bucketCapacity,serialNumber,condition,locationState,city,mechanicalCondition,hydraulicCondition].some(v=>v!==undefined);
            if (equipmentChanged) {
                await client.query(`
                    INSERT INTO "EquipmentDetails" ("listingId","brand","model","year","operatingHours","bucketCapacity","serialNumber","condition","state","city","mechanicalCondition","hydraulicCondition")
                    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
                    ON CONFLICT ("listingId") DO UPDATE SET "brand"=EXCLUDED."brand","model"=EXCLUDED."model","year"=EXCLUDED."year","operatingHours"=EXCLUDED."operatingHours","bucketCapacity"=EXCLUDED."bucketCapacity","serialNumber"=EXCLUDED."serialNumber","condition"=EXCLUDED."condition","state"=EXCLUDED."state","city"=EXCLUDED."city","mechanicalCondition"=EXCLUDED."mechanicalCondition","hydraulicCondition"=EXCLUDED."hydraulicCondition"`,
                    [listingId, brand||null, model||null, year!=null?toInt(year):null, hoursWorked!=null?toInt(hoursWorked):null,
                     bucketCapacity||null, serialNumber||null, condition||null, locationState||null, city||null,
                     mechanicalCondition||null, hydraulicCondition||null]);
            }

            const propertyChanged = [plotSize,plotUnit,bedrooms,bathrooms,floors,parkingSpaces,warehouseSize,factorySize,powerSupply,officeSpace,titleDocument,roadAccess,propertyState,propertyCity,address].some(v=>v!==undefined);
            if (propertyChanged) {
                await client.query(`
                    INSERT INTO "PropertyDetails" ("listingId","plotSize","plotUnit","bedrooms","bathrooms","floors","parkingSpaces","warehouseSize","factorySize","powerSupply","officeSpace","titleDocument","roadAccess","state","city","address")
                    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
                    ON CONFLICT ("listingId") DO UPDATE SET "plotSize"=EXCLUDED."plotSize","plotUnit"=EXCLUDED."plotUnit","bedrooms"=EXCLUDED."bedrooms","bathrooms"=EXCLUDED."bathrooms","floors"=EXCLUDED."floors","parkingSpaces"=EXCLUDED."parkingSpaces","warehouseSize"=EXCLUDED."warehouseSize","factorySize"=EXCLUDED."factorySize","powerSupply"=EXCLUDED."powerSupply","officeSpace"=EXCLUDED."officeSpace","titleDocument"=EXCLUDED."titleDocument","roadAccess"=EXCLUDED."roadAccess","state"=EXCLUDED."state","city"=EXCLUDED."city","address"=EXCLUDED."address"`,
                    [listingId, plotSize!=null?toFloat(plotSize):null, plotUnit||null, bedrooms!=null?toInt(bedrooms):null,
                     bathrooms!=null?toInt(bathrooms):null, floors!=null?toInt(floors):null, parkingSpaces!=null?toInt(parkingSpaces):null,
                     warehouseSize!=null?toFloat(warehouseSize):null, factorySize!=null?toFloat(factorySize):null, powerSupply||null,
                     officeSpace===true, titleDocument||null, roadAccess===true, propertyState||null, propertyCity||null, address||null]);
            }

            if ([quarryType,reserveEstimate,productionCapacity,miningLicense].some(v=>v!==undefined)) {
                await client.query(`
                    INSERT INTO "QuarryDetails" ("listingId","quarryType","reserveEstimate","productionCapacity","miningLicense")
                    VALUES ($1,$2,$3,$4,$5)
                    ON CONFLICT ("listingId") DO UPDATE SET "quarryType"=EXCLUDED."quarryType","reserveEstimate"=EXCLUDED."reserveEstimate","productionCapacity"=EXCLUDED."productionCapacity","miningLicense"=EXCLUDED."miningLicense"`,
                    [listingId, quarryType||null, reserveEstimate!=null?toFloat(reserveEstimate):null, productionCapacity||null, miningLicense||null]);
            }
            if ([partName,partBrand,partModel,partNumber,quantity,partCondition,partState,partCity].some(v=>v!==undefined)) {
                await client.query(`
                    INSERT INTO "SparePartDetails" ("listingId","partName","brand","model","partNumber","quantity","condition","state","city")
                    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
                    ON CONFLICT ("listingId") DO UPDATE SET "partName"=EXCLUDED."partName","brand"=EXCLUDED."brand","model"=EXCLUDED."model","partNumber"=EXCLUDED."partNumber","quantity"=EXCLUDED."quantity","condition"=EXCLUDED."condition","state"=EXCLUDED."state","city"=EXCLUDED."city"`,
                    [listingId, partName||null, partBrand||null, partModel||null, partNumber||null, quantity!=null?toInt(quantity):null,
                     partCondition||null, partState||null, partCity||null]);
            }

            let status = listing.status, isApproved = listing.isApproved, rejectReason = listing.rejectReason;
            if (listing.status === "REJECTED") { status = "PENDING"; isApproved = false; rejectReason = null; }
            const updated = await client.query(
                `UPDATE "Listing" SET "title"=$1,"description"=$2,"price"=$3,"categoryId"=$4,"isAuction"=$5,"status"=$6,"isApproved"=$7,"rejectReason"=$8
                 WHERE "id"=$9 RETURNING *`,
                [title, description, Number(price), Number(categoryId), isAuction===true, status, isApproved, rejectReason, listingId]
            );
            if (Array.isArray(images)) {
                await client.query(`DELETE FROM "ListingImage" WHERE "listingId"=$1`, [listingId]);
                for (const url of images) {
                    await client.query(`INSERT INTO "ListingImage" ("listingId","imageUrl") VALUES ($1,$2)`, [listingId, url]);
                }
            }
            return { status: 200, listing: updated.rows[0] };
        });
        if (outcome.status !== 200) return res.status(outcome.status).json(outcome.body);
        res.json({ message: "Listing updated successfully.", listing: outcome.listing });
    } catch (error) {
        console.error("UPDATE MY LISTING ERROR:", error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getMyProfile = async (req, res) => {
    try {
        const { rows } = await query(`
            SELECT "id","name","email","phone","whatsapp","companyName","location","about","createdAt","role","isApproved","avatar"
            FROM "User" WHERE "id"=$1
        `, [req.user.userId]);
        res.json(rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const updateMyProfile = async (req, res) => {
    try {
        const { name,phone,whatsapp,companyName,location,about,avatar } = req.body;
        const { rows } = await query(
            `UPDATE "User" SET "name"=$1,"phone"=$2,"whatsapp"=$3,"companyName"=$4,"location"=$5,"about"=$6,"avatar"=$7 WHERE "id"=$8 RETURNING *`,
            [name,phone,whatsapp,companyName,location,about,avatar||null,req.user.userId]
        );
        res.json(rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getMyAuctions = async (req, res) => {
    try {
        const { rows } = await query(`
            SELECT a.*,
                   jsonb_build_object(
                     'id',l."id",'title',l."title",'description',l."description",'price',l."price",
                     'isAuction',l."isAuction",'sellerId',l."sellerId",'categoryId',l."categoryId",
                     'isApproved',l."isApproved",'createdAt',l."createdAt",'rejectReason',l."rejectReason",
                     'status',l."status",'isSold',l."isSold",'soldAt',l."soldAt",
                     'listingimage',COALESCE((SELECT json_agg(i) FROM "ListingImage" i WHERE i."listingId"=l."id"),'[]'::json),
                     'category',to_jsonb(c)
                   ) AS "listing"
            FROM "Auction" a JOIN "Listing" l ON l."id"=a."listingId"
            JOIN "Category" c ON c."id"=l."categoryId"
            WHERE l."sellerId"=$1
        `, [req.user.userId]);
        res.json(rows.map(formatAuction));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getListingPerformance = async (req, res) => {
    try {
        const sellerId = req.user.userId;
        const days = Number(req.query.days) || 30;
        const since = new Date();
        since.setDate(since.getDate() - days);
        const { rows: listings } = await query(`SELECT "id" FROM "Listing" WHERE "sellerId"=$1`, [sellerId]);
        const listingIds = listings.map(l => l.id);
        if (listingIds.length === 0) return res.json({ days, points: [] });
        const { rows: views } = await query(
            `SELECT "createdAt" FROM "listingView"
             WHERE "listingId" = ANY($1::int[]) AND "createdAt" >= $2
             ORDER BY "createdAt" ASC`,
            [listingIds, since]
        );
        const buckets = {};
        for (let i=0;i<=days;i++) {
            const d = new Date(since); d.setDate(since.getDate()+i);
            buckets[d.toISOString().slice(0,10)] = 0;
        }
        for (const v of views) {
            const key = new Date(v.createdAt).toISOString().slice(0,10);
            if (buckets[key] != null) buckets[key] += 1;
        }
        const points = Object.entries(buckets).map(([date,count])=>({date,count}));
        res.json({ days, total: views.length, points });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = { getSellerStats,getMyListings,getMyListingById,getSellerProfile,getMyProfile,updateMyProfile,deleteMyListing,updateMyListing,getMyAuctions,getListingPerformance };
