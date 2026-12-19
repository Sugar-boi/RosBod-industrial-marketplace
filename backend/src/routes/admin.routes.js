const express = require("express");

const router = express.Router();

const authMiddleware = require("../middleware/auth.middleware");
const allowRoles = require("../middleware/role.middleware");
const {
    getPendingSellers,
    approveSeller,
    resendSellerApprovalEmail,
    getPendingListings,
    approveListing,
    getDashboardStats,
    getAllUsers,
    getAllSellers,
    getAllListings,
    getAllAuctions,
    getAllBids,
    rejectListing,
    deleteAdminListing,
    deleteAdminAuction,
} = require("../controllers/admin.controller");

router.use(authMiddleware, allowRoles("ADMIN"));

router.get("/pending-sellers", getPendingSellers);
router.get("/pending-listings", getPendingListings);
router.put("/approve-seller/:id", approveSeller);
router.post("/resend-seller-approval/:id", resendSellerApprovalEmail);
router.get("/dashboard-stats", getDashboardStats);
router.get("/users", getAllUsers);
router.put("/approve-listing/:id", approveListing);
router.get("/sellers", getAllSellers);
router.get("/listings", getAllListings);
router.delete("/listings/:id", deleteAdminListing);
router.get(
    "/auctions",
    getAllAuctions
);
router.delete("/auctions/:id", deleteAdminAuction);
router.get(
    "/bids",
    getAllBids
);
router.put(
    "/reject-listing/:id",
    authMiddleware,
    allowRoles("ADMIN"),
    rejectListing
);

module.exports = router;