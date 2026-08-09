const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

/**
 * Initialize Documents and Document Items tables
 */
const initDocumentTable = async () => {
  try {
    const createDocumentsQuery = `
      CREATE TABLE IF NOT EXISTS bills (
        id VARCHAR(36) PRIMARY KEY,
        bill_no VARCHAR(50) UNIQUE NOT NULL,
        client_name TEXT NOT NULL,
        delivery_address TEXT,
        date TIMESTAMP WITH TIME ZONE NOT NULL,
        challan_no VARCHAR(50),
        po_no VARCHAR(50),
        subject TEXT,
        grand_total NUMERIC(15, 2) NOT NULL,
        amount_in_words TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        type VARCHAR(50) DEFAULT 'bill',
        related_document_id VARCHAR(36),
        distributor_id VARCHAR(100),
        receiving_person VARCHAR(100),
        invoice_no VARCHAR(100)
      );
    `;
    
    // Add columns if they do not exist (for existing tables)
    const alterQuery = `
      ALTER TABLE bills 
      ADD COLUMN IF NOT EXISTS distributor_id VARCHAR(100),
      ADD COLUMN IF NOT EXISTS receiving_person VARCHAR(100),
      ADD COLUMN IF NOT EXISTS invoice_no VARCHAR(100),
      ADD COLUMN IF NOT EXISTS discount NUMERIC(15, 2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS tax NUMERIC(15, 2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS subtotal NUMERIC(15, 2) DEFAULT 0,
      ADD COLUMN IF NOT EXISTS proposal_terms TEXT,
      ADD COLUMN IF NOT EXISTS proposal_validity VARCHAR(100),
      ADD COLUMN IF NOT EXISTS currency VARCHAR(10) DEFAULT 'BDT';
    `;
    
    const createDocumentItemsQuery = `
      CREATE TABLE IF NOT EXISTS bill_items (
        id VARCHAR(36) PRIMARY KEY,
        bill_id VARCHAR(36) REFERENCES bills(id) ON DELETE CASCADE,
        description TEXT NOT NULL,
        unit VARCHAR(100),
        qty NUMERIC(15, 2) NOT NULL,
        unit_price NUMERIC(15, 2) NOT NULL,
        total_price NUMERIC(15, 2) NOT NULL
      );
    `;
    
    await db.query(createDocumentsQuery);
    await db.query(alterQuery);
    await db.query(createDocumentItemsQuery);
    console.log('Document tables initialized successfully');
  } catch (error) {
    console.error('Error initializing document table:', error);
  }
};

const generateDocumentNo = async (type = 'bill') => {
  let prefixStr = 'ETS-B-';
  if (type === 'invoice') prefixStr = 'ETS-INV-';
  else if (type === 'challan') prefixStr = 'ETS-CH-';
  else if (type === 'proposal') prefixStr = 'ETS-Q-';

  const now = new Date();
  const year = now.getFullYear().toString().slice(-2);
  const month = (now.getMonth() + 1).toString().padStart(2, '0');
  const prefix = `${prefixStr}${year}${month}-`;
  
  // Find latest document for this month and type
  const query = `
    SELECT bill_no 
    FROM bills 
    WHERE bill_no LIKE $1 AND type = $2
    ORDER BY created_at DESC 
    LIMIT 1;
  `;
  const { rows } = await db.query(query, [`${prefix}%`, type]);
  
  if (rows.length === 0) {
    return `${prefix}01`;
  }
  
  const lastDocNo = rows[0].bill_no;
  const lastSequence = parseInt(lastDocNo.split('-').pop(), 10);
  const nextSequence = (lastSequence + 1).toString().padStart(2, '0');
  
  return `${prefix}${nextSequence}`;
};

const createDocument = async (documentData) => {
  const { 
    client_name, 
    delivery_address, 
    date, 
    challan_no, 
    po_no, 
    subject, 
    grand_total, 
    amount_in_words, 
    items,
    type = 'bill',
    related_document_id = null,
    distributor_id,
    receiving_person,
    invoice_no,
    discount = 0,
    tax = 0,
    subtotal = 0,
    proposal_terms = null,
    proposal_validity = null,
    currency = 'BDT'
  } = documentData;
  
  const id = uuidv4();
  const bill_no = await generateDocumentNo(type);
  const client = await db.pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const insertDocQuery = `
      INSERT INTO bills (id, bill_no, client_name, delivery_address, date, challan_no, po_no, subject, grand_total, amount_in_words, type, related_document_id, distributor_id, receiving_person, invoice_no, subtotal, discount, tax, proposal_terms, proposal_validity, currency)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21)
      RETURNING *;
    `;
    
    const numSubtotal = Number(subtotal) || 0;
    const numDiscount = Number(discount) || 0;
    const numTax = Number(tax) || 0;
    const numGrandTotal = Number(grand_total) || 0;

    const { rows: docRows } = await client.query(insertDocQuery, [
      id, bill_no, client_name, delivery_address, date, challan_no, po_no, subject, numGrandTotal, amount_in_words, type, related_document_id, distributor_id, receiving_person, invoice_no, numSubtotal, numDiscount, numTax, proposal_terms, proposal_validity, currency
    ]);
    
    const doc = docRows[0];
    
    const insertItemQuery = `
      INSERT INTO bill_items (id, bill_id, description, unit, qty, unit_price, total_price)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *;
    `;
    
    const createdItems = [];
    for (const item of items) {
      const itemId = uuidv4();
      const { rows: itemRows } = await client.query(insertItemQuery, [
        itemId, id, item.description, item.unit, item.qty, item.unit_price, item.total_price
      ]);
      createdItems.push(itemRows[0]);
    }
    
    await client.query('COMMIT');
    client.release();
    
    return { ...doc, items: createdItems };
  } catch (error) {
    await client.query('ROLLBACK');
    client.release();
    throw error;
  }
};

const getAllDocuments = async (type) => {
  let query = `SELECT * FROM bills ORDER BY created_at DESC;`;
  let params = [];
  if (type) {
    query = `SELECT * FROM bills WHERE type = $1 ORDER BY created_at DESC;`;
    params = [type];
  }
  const { rows } = await db.query(query, params);
  return rows;
};

const getDocumentById = async (id) => {
  const docQuery = `SELECT * FROM bills WHERE id = $1;`;
  const { rows: docRows } = await db.query(docQuery, [id]);
  
  if (docRows.length === 0) return null;
  const doc = docRows[0];
  
  const itemsQuery = `SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY id ASC;`;
  const { rows: itemRows } = await db.query(itemsQuery, [id]);
  
  return { ...doc, items: itemRows };
};

const updateDocument = async (id, documentData) => {
  const { 
    client_name, 
    delivery_address, 
    date, 
    challan_no, 
    po_no, 
    subject, 
    grand_total, 
    amount_in_words, 
    items,
    distributor_id,
    receiving_person,
    invoice_no,
    subtotal = 0,
    discount = 0,
    tax = 0,
    proposal_terms = null,
    proposal_validity = null,
    currency = 'BDT'
  } = documentData;
  
  const client = await db.pool.connect();

  try {
    await client.query('BEGIN');
    
    const updateDocQuery = `
      UPDATE bills 
      SET client_name = $1, delivery_address = $2, date = $3, challan_no = $4, po_no = $5, subject = $6, grand_total = $7, amount_in_words = $8, distributor_id = $9, receiving_person = $10, invoice_no = $11, subtotal = $12, discount = $13, tax = $14, proposal_terms = $15, proposal_validity = $16, currency = $17
      WHERE id = $18
      RETURNING *;
    `;
    
    const numSubtotal = Number(subtotal) || 0;
    const numDiscount = Number(discount) || 0;
    const numTax = Number(tax) || 0;
    const numGrandTotal = Number(grand_total) || 0;

    const { rows: docRows } = await client.query(updateDocQuery, [
      client_name, delivery_address, date, challan_no, po_no, subject, numGrandTotal, amount_in_words, distributor_id, receiving_person, invoice_no, numSubtotal, numDiscount, numTax, proposal_terms, proposal_validity, currency, id
    ]);
    
    if (docRows.length === 0) {
      await client.query('ROLLBACK');
      client.release();
      return null;
    }
    
    const doc = docRows[0];
    
    // Delete existing items
    await client.query('DELETE FROM bill_items WHERE bill_id = $1', [id]);
    
    // Insert new items
    const insertItemQuery = `
      INSERT INTO bill_items (id, bill_id, description, unit, qty, unit_price, total_price)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *;
    `;
    
    const createdItems = [];
    for (const item of items) {
      const itemId = uuidv4();
      const { rows: itemRows } = await client.query(insertItemQuery, [
        itemId, id, item.description, item.unit, item.qty, item.unit_price, item.total_price
      ]);
      createdItems.push(itemRows[0]);
    }
    
    await client.query('COMMIT');
    client.release();
    
    return { ...doc, items: createdItems };
  } catch (error) {
    await client.query('ROLLBACK');
    client.release();
    throw error;
  }
};

const deleteDocument = async (id) => {
  const docQuery = `DELETE FROM bills WHERE id = $1 RETURNING *;`;
  const { rows } = await db.query(docQuery, [id]);
  return rows.length > 0;
};

module.exports = {
  initDocumentTable,
  generateDocumentNo,
  createDocument,
  getAllDocuments,
  getDocumentById,
  updateDocument,
  deleteDocument
};
