require('dotenv').config();
const { MongoClient } = require('mongodb');

const { MONGO_INITDB_ROOT_USERNAME, MONGO_INITDB_ROOT_PASSWORD, MONGO_HOST, MONGO_PORT, MONGO_DB } = process.env;

const url = `mongodb://${MONGO_INITDB_ROOT_USERNAME}:${MONGO_INITDB_ROOT_PASSWORD}@${MONGO_HOST}:${MONGO_PORT}`;
const client = new MongoClient(url);

let db = null;

async function connectToDatabase() {
  if (db) {
    return db;
  }

  try {
    await client.connect();
    console.log('Connected successfully to database');
    db = client.db(MONGO_DB);
    return db;
  } catch (err) {
    console.error('Failed to connect to database', err);
    process.exit(1);
  }
}

module.exports = { connectToDatabase };
