const { query } = require("../lib/db");

const getNotifications = async (req, res) => {
    try {
        console.log(
            "NOTIFICATION USER:",
            req.user
        );
        const notifications = (await query(
            `SELECT to_jsonb(n) || jsonb_build_object(
                'listing', to_jsonb(l),
                'auction', to_jsonb(a)
             ) AS notification
             FROM "Notification" n
             LEFT JOIN "Listing" l ON l."id" = n."listingId"
             LEFT JOIN "Auction" a ON a."id" = n."auctionId"
             WHERE n."userId" = $1
             ORDER BY n."createdAt" DESC`,
            [req.user.userId]
        )).rows.map((row) => row.notification);

        res.json(notifications);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server Error",
        });
    }
};

const markAsRead = async (req, res) => {
    try {
        const notificationId = Number(
            req.params.id
        );

        const updatedNotification = (await query(
            `UPDATE "Notification"
             SET "isRead" = $1
             WHERE "id" = $2 AND "userId" = $3
             RETURNING *`,
            [true, notificationId, req.user.userId]
        )).rows[0];

        if (!updatedNotification) {
            return res.status(404).json({
                message: "Notification not found",
            });
        }

        res.json(updatedNotification);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server Error",
        });
    }
};

const getUnreadCount = async (req, res) => {
    try {
        const result = await query(
            'SELECT COUNT(*) FROM "Notification" WHERE "userId" = $1 AND "isRead" = $2',
            [req.user.userId, false]
        );
        const count = Number(result.rows[0].count);

        res.json({ count });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server Error",
        });
    }
};

module.exports = {
    getNotifications,
    markAsRead,
    getUnreadCount,
};