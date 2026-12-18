const authMiddleware = require("../middleware/auth.middleware");
const optionalAuth = require("../middleware/optionalAuth.middleware");
const { query } = require("../lib/db");
const allowRoles = require("../middleware/role.middleware");
const express = require("express");

const router = express.Router();

const {
    createListing,
    getListings,
    getSitemapListings,
    getListingById,
    getRelatedListings,
    markListingSold,
    getListingsByIds,
    getMyListings,
    recordListingView
} = require("../controllers/listing.controller");

router.post(
    "/",
    authMiddleware,
    allowRoles("ADMIN", "SELLER"),
    createListing
);

router.post(
    "/by-ids",
    getListingsByIds
);

router.put(
    "/:id/approve",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {
        const listingId = Number(req.params.id);

        const result = await query(
            `UPDATE "Listing"
             SET "isApproved" = true, "status" = $1
             WHERE "id" = $2
             RETURNING *`,
            ["APPROVED", listingId],
        );
        if (result.rowCount === 0) {
            throw new Error("Listing not found");
        }
        res.json(result.rows[0]);
    }
);

router.put(
    "/:id/sold",
    authMiddleware,
    markListingSold
);

router.put(
    "/:id/reject",
    authMiddleware,
    allowRoles("ADMIN"),
    async (req, res) => {
        const listingId = Number(req.params.id);

        const result = await query(
            `UPDATE "Listing"
             SET "status" = $1, "isApproved" = false
             WHERE "id" = $2
             RETURNING *`,
            ["REJECTED", listingId],
        );
        if (result.rowCount === 0) {
            throw new Error("Listing not found");
        }
        res.json(result.rows[0]);
    }
);
router.post("/:id/view", recordListingView);

router.get("/", getListings);
router.get("/sitemap", getSitemapListings);

router.get(
    "/my-listings",
    authMiddleware,
    getMyListings
);

router.get(
    "/:id/related",
    getRelatedListings
);

router.get(
    "/:id",
    optionalAuth,
    getListingById
);



module.exports = router;