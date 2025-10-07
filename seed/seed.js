require('dotenv').config();
const { MongoClient } = require('mongodb');
const fs = require('fs');
const path = require('path');

const { MONGO_INITDB_ROOT_USERNAME, MONGO_INITDB_ROOT_PASSWORD, MONGO_HOST, MONGO_PORT, MONGO_DB } = process.env;

const url = `mongodb://${MONGO_INITDB_ROOT_USERNAME}:${MONGO_INITDB_ROOT_PASSWORD}@${MONGO_HOST}:${MONGO_PORT}`;
const client = new MongoClient(url);

const realityShowsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'reality_shows.json'), 'utf8'));
const premiosData = JSON.parse(fs.readFileSync(path.join(__dirname, 'premios.json'), 'utf8'));
const realityShowSchema = JSON.parse(fs.readFileSync(path.join(__dirname, '../src/reality_show_schema.json'), 'utf8'));

async function main() {
  try {
    await client.connect();
    console.log('Connected successfully to server');
    const db = client.db(MONGO_DB);

    // Drop collections if they exist to ensure a clean slate
    try {
      await db.collection('reality_shows').drop();
      console.log('Collection "reality_shows" dropped.');
    } catch (err) {
      if (err.codeName !== 'NamespaceNotFound') {
        throw err;
      }
    }
    try {
      await db.collection('premios').drop();
      console.log('Collection "premios" dropped.');
    } catch (err) {
      if (err.codeName !== 'NamespaceNotFound') {
        throw err;
      }
    }

    // Create collections with validators
    await db.createCollection('premios');
    await db.createCollection('reality_shows', {
      validator: { $jsonSchema: realityShowSchema }
    });
    console.log('Collections created with validators.');

    // Insert data
    const premiosCollection = db.collection('premios');
    await premiosCollection.insertMany(premiosData);
    console.log(`${premiosData.length} documents were inserted into the "premios" collection.`);

    const realityShowsCollection = db.collection('reality_shows');

    // Assign a prize to the first participant of the first show for testing
    if (realityShowsData.length > 0 && realityShowsData[0].participantes.length > 0 && premiosData.length > 0) {
      const prize_to_assign = premiosData.find(p => p.valor === 70000);
      if (prize_to_assign) {
        realityShowsData[0].participantes[0].premios_ganhos = [{
          premio_id: new (require('mongodb').ObjectId)(),
          data_recebimento: new Date(),
          nome_premio: prize_to_assign.nome_premio,
          valor: prize_to_assign.valor
        }];
      }
    }

    // Convert date strings to Date objects and add votes/premios_ganhos fields
    const showsWithDates = realityShowsData.map(show => ({
      ...show,
      participantes: show.participantes.map(p => ({
        ...p,
        _id: new (require('mongodb').ObjectId)(),
        data_nascimento: new Date(p.data_nascimento),
        votos: p.votos || 0,
        premios_ganhos: p.premios_ganhos || []
      }))
    }));
    await realityShowsCollection.insertMany(showsWithDates);
    console.log(`${showsWithDates.length} documents were inserted into the "reality_shows" collection.`);

  } catch (err) {
    console.error(err);
  } finally {
    await client.close();
    console.log('Connection closed.');
  }
}

main();