const { query, transaction } = require("../lib/db");

const formatListing = (listing) => {
    if (!listing) return listing;

    const {
        user,
        listingimage,
        ...rest
    } = listing;

    return {
        ...rest,
        seller: user,
        images: listingimage || [],
    };
};

const toFloat = (value) =>
    value === "" || value === null || value === undefined || Number.isNaN(Number(value))
        ? null
        : Number(value);

const toInt = (value) => {
    const number = toFloat(value);
    return number === null ? null : Math.trunc(number);
};

const listingSelect = ({
    user = false,
    category = false,
    images = false,
    equipment = false,
    property = false,
    quarry = false,
    sparePart = false,
    auction = false,
    bids = false,
    userSummary = false,
} = {}) => {
    const selections = [];

    if (userSummary) {
        selections.push(`(
            SELECT jsonb_build_object(
                'id', u."id",
                'name', u."name",
                'isApproved', u."isApproved"
            )
            FROM "User" u
            WHERE u."id" = l."sellerId"
        ) AS "user"`);
    } else if (user) {
        selections.push(`(
            SELECT to_jsonb(u)
            FROM "User" u
            WHERE u."id" = l."sellerId"
        ) AS "user"`);
    }

    if (category) {
        selections.push(`(
            SELECT to_jsonb(c) || jsonb_build_object(
                'category',
                CASE WHEN parent."id" IS NULL THEN NULL ELSE to_jsonb(parent) END
            )
            FROM "Category" c
            LEFT JOIN "Category" parent ON parent."id" = c."parentId"
            WHERE c."id" = l."categoryId"
        ) AS "category"`);
    }

    if (images) {
        selections.push(`COALESCE((
            SELECT jsonb_agg(to_jsonb(li) ORDER BY li."id")
            FROM "ListingImage" li
            WHERE li."listingId" = l."id"
        ), '[]'::jsonb) AS "listingimage"`);
    }

    for (const [enabled, table, alias] of [
        [equipment, "EquipmentDetails", "equipmentDetails"],
        [property, "PropertyDetails", "propertyDetails"],
        [quarry, "QuarryDetails", "quarryDetails"],
        [sparePart, "SparePartDetails", "sparepartDetails"],
    ]) {
        if (enabled) {
            selections.push(`(
                SELECT to_jsonb(details)
                FROM "${table}" details
                WHERE details."listingId" = l."id"
            ) AS "${alias}"`);
        }
    }

    if (auction) {
        if (bids) {
            selections.push(`(
                SELECT to_jsonb(a) || jsonb_build_object(
                    'bid',
                    COALESCE((
                        SELECT jsonb_agg(to_jsonb(bid))
                        FROM "Bid" bid
                        WHERE bid."auctionId" = a."id"
                    ), '[]'::jsonb)
                )
                FROM "Auction" a
                WHERE a."listingId" = l."id"
            ) AS "auction"`);
        } else {
            selections.push(`(
                SELECT to_jsonb(a)
                FROM "Auction" a
                WHERE a."listingId" = l."id"
            ) AS "auction"`);
        }
    }

    return `SELECT l.*${selections.length ? `,\n${selections.join(",\n")}` : ""}
        FROM "Listing" l`;
};

const FULL_LISTING_RELATIONS = {
    user: true,
    category: true,
    images: true,
    equipment: true,
    property: true,
    quarry: true,
    sparePart: true,
};

const createListing = async (req, res) => {
    try {
        const userResult = await query(
            `SELECT * FROM "User" WHERE "id" = $1`,
            [req.user.userId],
        );
        const user = userResult.rows[0];

        console.log("JWT USER ID:", req.user.userId);
        console.log("DB USER:", user);

        if (!user) {
            return res.status(401).json({ message: "Unauthorized" });
        }

        if (!["ADMIN", "SELLER"].includes(user.role)) {
            return res.status(403).json({
                message: "Access denied",
            });
        }

        if (user.role === "SELLER" && !user.isApproved) {
            return res.status(403).json({
                message:
                    "Your seller account is pending approval. You cannot create listings yet.",
            });
        }

        const isAdmin = user.role === "ADMIN";
        const listingStatus = isAdmin ? "APPROVED" : "PENDING";
        const isApproved = isAdmin;

        const {
            title,
            description,
            price,
            images,
            categoryId,
            isAuction,
            equipment,
            property,
            quarry,
            sparePart,
        } = req.body;

        console.log("REQ BODY:", req.body);
        console.log("CATEGORY ID:", categoryId);

        const listing = await transaction(async (client) => {
            const inserted = await client.query(
                `INSERT INTO "Listing"
                    ("title", "description", "price", "sellerId", "categoryId", "isAuction", "isApproved", "status")
                 VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                 RETURNING *`,
                [
                    title,
                    description,
                    price,
                    user.id,
                    categoryId,
                    isAuction === undefined ? false : isAuction,
                    isApproved,
                    listingStatus,
                ],
            );
            const createdListing = inserted.rows[0];
            const listingId = createdListing.id;

            if (Array.isArray(images)) {
                for (const imageUrl of images) {
                    await client.query(
                        `INSERT INTO "ListingImage" ("imageUrl", "listingId")
                         VALUES ($1, $2)`,
                        [imageUrl, listingId],
                    );
                }
            }

            const categoryResult = await client.query(
                `SELECT parent."name" AS "parentName"
                 FROM "Category" category
                 LEFT JOIN "Category" parent ON parent."id" = category."parentId"
                 WHERE category."id" = $1`,
                [Number(categoryId)],
            );
            const categoryGroup = categoryResult.rows[0]?.parentName;

            if (categoryGroup === "Equipment" && equipment) {
                await client.query(
                    `INSERT INTO "EquipmentDetails"
                        ("listingId", "brand", "model", "year", "operatingHours", "bucketCapacity",
                         "serialNumber", "condition", "state", "city", "mechanicalCondition", "hydraulicCondition")
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
                    [
                        listingId,
                        equipment.brand,
                        equipment.model,
                        toInt(equipment.year),
                        toInt(equipment.operatingHours),
                        equipment.bucketCapacity,
                        equipment.serialNumber,
                        equipment.condition,
                        equipment.state,
                        equipment.city,
                        equipment.mechanicalCondition,
                        equipment.hydraulicCondition,
                    ],
                );
            }

            if (categoryGroup === "Properties" && property) {
                await client.query(
                    `INSERT INTO "PropertyDetails"
                        ("listingId", "propertyType", "plotSize", "plotUnit", "bedrooms", "bathrooms",
                         "floors", "parkingSpaces", "warehouseSize", "factorySize", "powerSupply",
                         "officeSpace", "titleDocument", "roadAccess", "state", "city", "address")
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)`,
                    [
                        listingId,
                        property.propertyType,
                        toFloat(property.plotSize),
                        property.plotUnit,
                        toInt(property.bedrooms),
                        toInt(property.bathrooms),
                        toInt(property.floors),
                        toInt(property.parkingSpaces),
                        toFloat(property.warehouseSize),
                        toFloat(property.factorySize),
                        property.powerSupply,
                        property.officeSpace,
                        property.titleDocument,
                        property.roadAccess,
                        property.state,
                        property.city,
                        property.address,
                    ],
                );
            }

            if (categoryGroup === "Quarry" && quarry) {
                await client.query(
                    `INSERT INTO "QuarryDetails"
                        ("listingId", "quarryType", "reserveEstimate", "productionCapacity",
                         "miningLicense", "state", "city")
                     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [
                        listingId,
                        quarry.quarryType || null,
                        quarry.reserveEstimate !== " " && quarry.reserveEstimate != null
                            ? toFloat(quarry.reserveEstimate)
                            : null,
                        quarry.productionCapacity || null,
                        quarry.miningLicense || null,
                        quarry.state || null,
                        quarry.city || null,
                    ],
                );
            }

            if (categoryGroup === "Spare Parts" && sparePart) {
                await client.query(
                    `INSERT INTO "SparePartDetails"
                        ("listingId", "partName", "brand", "model", "partNumber", "quantity",
                         "condition", "state", "city")
                     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
                    [
                        listingId,
                        sparePart.partName,
                        sparePart.brand,
                        sparePart.model,
                        sparePart.partNumber,
                        toInt(sparePart.quantity),
                        sparePart.condition,
                        sparePart.state,
                        sparePart.city,
                    ],
                );
            }

            if (!isAdmin) {
                await client.query(
                    `INSERT INTO "Notification" ("userId", "message")
                     SELECT "id", $1 FROM "User" WHERE "role" = 'ADMIN'::"user_role"`,
                    [`${createdListing.title} is awaiting approval`],
                );
            }

            if (isAuction) {
                const startDate = new Date();
                const endDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
                await client.query(
                    `INSERT INTO "Auction"
                        ("listingId", "startingBid", "currentBid", "startDate", "endDate", "updatedAt")
                     VALUES ($1, $2, $2, $3, $4, $3)`,
                    [listingId, price, startDate, endDate],
                );
            }

            const imageResult = await client.query(
                `SELECT * FROM "ListingImage" WHERE "listingId" = $1 ORDER BY "id"`,
                [listingId],
            );
            createdListing.listingimage = imageResult.rows;
            return createdListing;
        });

        const responseListing = formatListing(listing);
        console.log("RETURNING LISTING:");
        console.log(responseListing);
        return res.status(201).json({
            ...responseListing,
            createdByRole: user.role,
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const recordListingView = async (req, res) => {
    try {
        const listingId = Number(req.params.id);
        const listingResult = await query(
            `SELECT * FROM "Listing" WHERE "id" = $1`,
            [listingId],
        );
        const listing = listingResult.rows[0];

        if (!listing || !listing.isApproved) {
            return res.status(404).json({ message: "Listing not found" });
        }

        await query(
            `INSERT INTO "listingView" ("listingId") VALUES ($1)`,
            [listingId],
        );
        res.json({ ok: true });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getMyListings = async (req, res) => {
    try {
        const sql = listingSelect({
            category: true,
            images: true,
            auction: true,
        });
        const result = await query(
            `${sql}
             WHERE l."sellerId" = $1
             ORDER BY l."createdAt" DESC`,
            [req.user.userId],
        );
        res.status(200).json(result.rows.map(formatListing));
    } catch (error) {
        console.error("GET MY LISTINGS ERROR:", error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getListings = async (req, res) => {
    try {
        const { search, categoryId, sort } = req.query;
        const values = [];
        const conditions = ['l."isApproved" = true'];

        if (search) {
            values.push(search);
            conditions.push(`l."title" LIKE '%' || $${values.length} || '%'`);
        }

        if (categoryId) {
            values.push(Number(categoryId));
            conditions.push(`l."categoryId" = $${values.length}`);
        }

        const sortColumns = {
            oldest: 'l."createdAt" ASC',
            priceAsc: 'l."price" ASC',
            priceDesc: 'l."price" DESC',
        };
        const orderBy = sortColumns[sort] || 'l."createdAt" DESC';
        const result = await query(
            `${listingSelect({ ...FULL_LISTING_RELATIONS, auction: true, bids: true })}
             WHERE ${conditions.join(" AND ")}
             ORDER BY ${orderBy}`,
            values,
        );
        res.json(result.rows.map(formatListing));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getSitemapListings = async (req, res) => {
    try {
        const result = await query(
            `SELECT "id", "categoryId"
             FROM "Listing"
             WHERE "isApproved" = true AND "isSold" = false
             ORDER BY "createdAt" DESC`,
        );
        res.json(result.rows);
    } catch (error) {
        console.error("Failed to load public listings for sitemap:", error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getRelatedListings = async (req, res) => {
    try {
        const listingId = Number(req.params.id);
        const listingResult = await query(
            `SELECT "id", "categoryId" FROM "Listing" WHERE "id" = $1`,
            [listingId],
        );
        const listing = listingResult.rows[0];

        if (!listing) {
            return res.status(404).json({ message: "Listing not found" });
        }

        const select = listingSelect({ ...FULL_LISTING_RELATIONS, auction: true });
        const sameCategoryResult = await query(
            `${select}
             WHERE l."id" <> $1
               AND l."isApproved" = true
               AND l."isSold" = false
               AND l."categoryId" = $2
             ORDER BY l."createdAt" DESC
             LIMIT 4`,
            [listing.id, listing.categoryId],
        );
        const sameCategoryListings = sameCategoryResult.rows;

        if (sameCategoryListings.length >= 4) {
            return res.json(sameCategoryListings.map(formatListing));
        }

        const remainingCount = 4 - sameCategoryListings.length;
        const excludedIds = [
            listing.id,
            ...sameCategoryListings.map((relatedListing) => relatedListing.id),
        ];
        const fallbackResult = await query(
            `${select}
             WHERE NOT (l."id" = ANY($1::integer[]))
               AND l."isApproved" = true
               AND l."isSold" = false
             ORDER BY l."createdAt" DESC
             LIMIT $2`,
            [excludedIds, remainingCount],
        );

        return res.json(
            [...sameCategoryListings, ...fallbackResult.rows].map(formatListing),
        );
    } catch (error) {
        console.error("Failed to get related listings:", error);
        return res.status(500).json({ message: "Server Error" });
    }
};

const markListingSold = async (req, res) => {
    try {
        const listingResult = await query(
            `SELECT * FROM "Listing" WHERE "id" = $1`,
            [Number(req.params.id)],
        );
        const listing = listingResult.rows[0];

        if (!listing) {
            return res.status(404).json({ message: "Listing not found" });
        }

        if (listing.sellerId !== req.user.userId) {
            return res.status(403).json({ message: "Unauthorized" });
        }

        const updatedResult = await query(
            `UPDATE "Listing"
             SET "isSold" = true, "soldAt" = $1
             WHERE "id" = $2
             RETURNING *`,
            [new Date(), listing.id],
        );
        res.json(updatedResult.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getListingById = async (req, res) => {
    try {
        const result = await query(
            `${listingSelect({ ...FULL_LISTING_RELATIONS, auction: true, bids: true })}
             WHERE l."id" = $1`,
            [Number(req.params.id)],
        );
        const listing = result.rows[0];

        if (!listing) {
            return res.status(404).json({ message: "Listing not found" });
        }

        const formattedListing = formatListing(listing);
        console.log("========== DEBUG ==========");
        console.log("Listing seller:", listing.sellerId);
        console.log("Approved:", listing.isApproved);
        console.log("REQ.USER:", req.user);
        const isOwner = req.user && listing.sellerId === req.user.userId;
        const isAdmin = req.user && req.user.role === "ADMIN";
        console.log("isOwner:", isOwner);
        console.log("isAdmin:", isAdmin);
        console.log("===========================");

        if (listing.isApproved || isAdmin || isOwner) {
            return res.json(formattedListing);
        }

        return res.status(403).json({ message: "Listing pending approval" });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

const getListingsByIds = async (req, res) => {
    try {
        const { ids } = req.body;
        const result = await query(
            `${listingSelect({
                category: true,
                images: true,
                equipment: true,
                property: true,
                quarry: true,
                sparePart: true,
                auction: true,
                userSummary: true,
            })}
             WHERE l."id" = ANY($1::integer[])`,
            [ids],
        );
        res.json(result.rows.map(formatListing));
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: "Server Error" });
    }
};

module.exports = {
    createListing,
    getListings,
    getSitemapListings,
    getListingById,
    getMyListings,
    getRelatedListings,
    markListingSold,
    getListingsByIds,
    recordListingView,
};
