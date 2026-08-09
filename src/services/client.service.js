const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

const initClientTable = async () => {
  try {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS clients (
        id VARCHAR(36) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        address TEXT,
        distributor_id VARCHAR(100),
        receiving_person VARCHAR(100),
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `;
    await db.query(createTableQuery);
    console.log('Client table initialized successfully');
  } catch (error) {
    console.error('Error initializing client table:', error);
  }
};

const createClient = async (clientData) => {
  const { name, address, distributor_id, receiving_person } = clientData;
  const id = uuidv4();
  const query = `
    INSERT INTO clients (id, name, address, distributor_id, receiving_person)
    VALUES ($1, $2, $3, $4, $5)
    RETURNING *;
  `;
  const values = [id, name, address, distributor_id, receiving_person];
  const result = await db.query(query, values);
  return result.rows[0];
};

const getAllClients = async () => {
  const query = 'SELECT * FROM clients ORDER BY created_at DESC;';
  const result = await db.query(query);
  return result.rows;
};

const getClientById = async (id) => {
  const query = 'SELECT * FROM clients WHERE id = $1;';
  const result = await db.query(query, [id]);
  return result.rows[0];
};

const updateClient = async (id, clientData) => {
  const { name, address, distributor_id, receiving_person } = clientData;
  const query = `
    UPDATE clients 
    SET name = $1, address = $2, distributor_id = $3, receiving_person = $4
    WHERE id = $5
    RETURNING *;
  `;
  const values = [name, address, distributor_id, receiving_person, id];
  const result = await db.query(query, values);
  return result.rows[0];
};

const deleteClient = async (id) => {
  const query = 'DELETE FROM clients WHERE id = $1 RETURNING *;';
  const result = await db.query(query, [id]);
  return result.rows[0];
};

module.exports = {
  initClientTable,
  createClient,
  getAllClients,
  getClientById,
  updateClient,
  deleteClient
};
