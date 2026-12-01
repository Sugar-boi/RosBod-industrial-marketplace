const { query } = require("../lib/db");

const getCategories = async (req, res) => {
     console.log("GET CATEGORIES HIT");
    try {
        const categories = (await query('SELECT * FROM "Category"')).rows;

        res.json(categories);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server Error",
        });
    }
};

const createCategory = async (req, res) => {
    try {
        const { name } = req.body;

        const category = (await query(
            'INSERT INTO "Category" ("name") VALUES ($1) RETURNING *',
            [name]
        )).rows[0];

        res.status(201).json(category);
    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: "Server Error",
        });
    }
};

module.exports = {
    getCategories,
    createCategory,
};