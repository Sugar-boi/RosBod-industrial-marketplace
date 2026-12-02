const express = require("express");
const cors = require("cors");

const app = express();
const configuredOrigins = (process.env.FRONTEND_URL || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
    .map((origin) => new URL(origin).origin);
const allowedOrigins = [
    ...new Set([
        ...configuredOrigins,
        "https://rosebod.com",
        "https://www.rosebod.com",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ]),
];

app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});
app.use(
    cors({
        origin: allowedOrigins,
        credentials: true,
    })
);
app.use(express.json());

const notificationRoutes = require("./routes/notification.routes");
const authRoutes = require("./routes/auth.routes");
const listingRoutes = require("./routes/listing.routes");
const auctionRoutes = require("./routes/auctions.routes");
const adminRoutes = require("./routes/admin.routes");
const categoryRoutes = require("./routes/category.routes");
const sellerRoutes = require("./routes/seller.routes");
const uploadRoutes = require("./routes/upload.routes");
const favoriteRoutes = require("./routes/favorite.routes");
const buyerRoutes = require("./routes/buyer.routes");
const homeRoutes = require("./routes/home.routes");
const reviewRoutes = require("./routes/reviewRoutes");





app.use("/api/buyer", buyerRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/listings", listingRoutes);
app.use("/api/auctions", auctionRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/sellers", sellerRoutes);
app.use("/api/uploads", uploadRoutes);
app.use("/api/favorites", favoriteRoutes);
app.use("/api/home", homeRoutes);
app.use("/api/reviews", reviewRoutes);

app.get("/", (req, res) => {
    res.json({ message: "Industrial Marketplace API", });
});

module.exports = app;