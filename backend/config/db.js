const { Pool, Client, types } = require('pg');
const dotenv = require('dotenv');

dotenv.config();

// Parse numeric values as floats instead of strings
const numericTypeOID = 1700;
types.setTypeParser(numericTypeOID, value => parseFloat(value));

// Load environment variables
const user = process.env.DB_USER;
const host = process.env.DB_HOST;
const database = process.env.DB_NAME;
const password = process.env.DB_PASSWORD;
const db_port = process.env.DB_PORT;

// Create connection string (optional)
const pg_promise_connection = `postgres://${user}:${password}@${host}:${db_port}/${database}`;

// Create PostgreSQL pool
const pool = new Pool({
  user: user,
  host: host,
  database: database,
  password: password,
  port: db_port,
  max: process.env.MAX_PG_CLIENTS || 1000, // Maximum number of clients in the pool
  idleTimeoutMillis: 10000, // Close idle clients after 10 seconds
  connectionTimeoutMillis: 10000, // Timeout after 10 seconds if cannot connect
});
const check_db = new Pool({
    user: user,
    host: host,
    database: 'postgres',
    password: password,
    port: db_port,
    connectionLimit: 1000
});

// Create client (optional, if you want direct queries)
const client = new Client({
  user: user,
  host: host,
  database: database,
  password: password,
  port: db_port,
});

// Test the connection
pool.connect((err) => {
  if (err) {
    console.error('❌ Error connecting to PostgreSQL:', err.message);
  } else {
    console.log(`✅ Connected to PostgreSQL database: ${database}`);
  }
});
check_db.connect(function (err) {
    if (err) {
        throw err;
    } else {
        console.log("Postgres Database Connected")
    }
});

// Export connections
module.exports = pool;
module.exports.check_db = check_db
module.exports.pg_promise_connection = pg_promise_connection;
