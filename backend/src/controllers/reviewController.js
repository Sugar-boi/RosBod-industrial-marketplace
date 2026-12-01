const { query } = require("../lib/db");
const formatReview = (review) => {
  if (!review) return review;

  const {
    user_review_buyerIdTouser,
    ...rest
  } = review;

  return {
    ...rest,
    buyer: user_review_buyerIdTouser,
  };
};

const createReview = async (req, res) => {
  try {
    const buyerId = req.user.userId;

    const {
      listingId,
      rating,
      comment,
    } = req.body;

    const listing = (await query(
      'SELECT "id", "sellerId" FROM "Listing" WHERE "id" = $1',
      [Number(listingId)]
    )).rows[0];

    if (!listing) {
      return res.status(404).json({
        message: "Listing not found",
      });
    }
    if (listing.sellerId === buyerId) {
      return res.status(400).json({
        message: "You cannot review your own listing.",
      });
    }

    console.log(req.user);
    console.log("buyerId:", buyerId);

    const existingReview = (await query(
      'SELECT "id" FROM "Review" WHERE "buyerId" = $1 AND "listingId" = $2',
      [buyerId, listing.id]
    )).rows[0];
    if (existingReview) {
      return res.status(400).json({
        message: "You have already reviewed this listing.",
      });
    }

    const review = (await query(
      `INSERT INTO "Review" ("rating", "comment", "buyerId", "sellerId", "listingId")
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [rating, comment, buyerId, listing.sellerId, listing.id]
    )).rows[0];

    res.status(201).json(review);

  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: "Server error",
    });
  }
};

const getListingReviews = async (req, res) => {
  try {
    const reviews = (await query(
      `SELECT to_jsonb(r) || jsonb_build_object(
          'user_review_buyerIdTouser', jsonb_build_object('name', buyer."name"),
          'listing', jsonb_build_object('id', l."id", 'title', l."title")
       ) AS review
       FROM "Review" r
       JOIN "User" buyer ON buyer."id" = r."buyerId"
       JOIN "Listing" l ON l."id" = r."listingId"
       WHERE r."listingId" = $1
       ORDER BY r."createdAt" DESC`,
      [Number(req.params.id)]
    )).rows.map((row) => row.review);

    res.json(reviews.map(formatReview));
  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: "Server Error",
    });
  }
};

const getSellerReviews = async (req, res) => {
  try {
    const reviews = (await query(
      `SELECT to_jsonb(r) || jsonb_build_object(
          'user_review_buyerIdTouser', jsonb_build_object('name', buyer."name"),
          'listing', jsonb_build_object('id', l."id", 'title', l."title")
       ) AS review
       FROM "Review" r
       JOIN "User" buyer ON buyer."id" = r."buyerId"
       JOIN "Listing" l ON l."id" = r."listingId"
       WHERE r."sellerId" = $1
       ORDER BY r."createdAt" DESC`,
      [Number(req.params.id)]
    )).rows.map((row) => row.review);

    res.json(reviews.map(formatReview));
  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: "Server Error",
    });
  }
};

module.exports = {
  createReview,
  getSellerReviews,
  getListingReviews,
};