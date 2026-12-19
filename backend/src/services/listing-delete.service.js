const deleteListingRecords = async (client, listingId) => {
    await client.query(`DELETE FROM "ListingImage" WHERE "listingId"=$1`, [listingId]);
    await client.query(`DELETE FROM "Favorite" WHERE "listingId"=$1`, [listingId]);
    await client.query(`DELETE FROM "Review" WHERE "listingId"=$1`, [listingId]);
    await client.query(`DELETE FROM "Notification" WHERE "listingId"=$1`, [listingId]);
    await client.query(`DELETE FROM "EquipmentDetails" WHERE "listingId"=$1`, [listingId]);
    await client.query(`DELETE FROM "PropertyDetails" WHERE "listingId"=$1`, [listingId]);
    await client.query(`DELETE FROM "QuarryDetails" WHERE "listingId"=$1`, [listingId]);
    await client.query(`DELETE FROM "SparePartDetails" WHERE "listingId"=$1`, [listingId]);
    await client.query(
        `DELETE FROM "Bid"
         WHERE "auctionId" IN (
             SELECT "id" FROM "Auction" WHERE "listingId"=$1
         )`,
        [listingId],
    );
    await client.query(`DELETE FROM "Auction" WHERE "listingId"=$1`, [listingId]);
    await client.query(`DELETE FROM "Listing" WHERE "id"=$1`, [listingId]);
};

module.exports = { deleteListingRecords };
