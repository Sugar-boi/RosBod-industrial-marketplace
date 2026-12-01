const { Pool } = require("pg");

if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set to connect to Supabase PostgreSQL.");
}

const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 10000,
});

async function transaction(callback) {
    const client = await pool.connect();

    try {
        await client.query("BEGIN");
        const result = await callback(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        try {
            await client.query("ROLLBACK");
        } catch (rollbackError) {
            console.error("Failed to roll back PostgreSQL transaction:", rollbackError);
        }
        throw error;
    } finally {
        client.release();
    }
}

module.exports = {
    query: (text, values) => pool.query(text, values),
    transaction,
    pool,
};
