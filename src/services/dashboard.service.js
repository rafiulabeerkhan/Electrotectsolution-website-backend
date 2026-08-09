const db = require('../config/database');

const getDashboardStats = async () => {
  try {
    // 1. Total Clients
    const clientResult = await db.query('SELECT COUNT(*) as total FROM clients');
    const totalClients = parseInt(clientResult.rows[0].total, 10);

    // 2. Total Products
    const productResult = await db.query('SELECT COUNT(*) as total FROM products');
    const totalProducts = parseInt(productResult.rows[0].total, 10);

    // 3. Document Counts
    const documentCountsResult = await db.query(`
      SELECT type, COUNT(*) as count 
      FROM bills 
      GROUP BY type
    `);
    
    let totalInvoices = 0;
    let totalChallans = 0;
    let totalProposals = 0;

    documentCountsResult.rows.forEach(row => {
      if (row.type === 'invoice') totalInvoices = parseInt(row.count, 10);
      else if (row.type === 'challan') totalChallans = parseInt(row.count, 10);
      else if (row.type === 'proposal') totalProposals = parseInt(row.count, 10);
    });

    // 4. Total Invoice Revenue
    const revenueResult = await db.query(`
      SELECT SUM(grand_total) as revenue 
      FROM bills 
      WHERE type = 'invoice'
    `);
    const totalRevenue = parseFloat(revenueResult.rows[0].revenue || 0);

    // 5. Recent Activity (Latest 5 documents)
    const recentActivityResult = await db.query(`
      SELECT id, bill_no, client_name, type, grand_total, created_at 
      FROM bills 
      ORDER BY created_at DESC 
      LIMIT 5
    `);
    const recentDocuments = recentActivityResult.rows;

    return {
      totalClients,
      totalProducts,
      totalInvoices,
      totalChallans,
      totalProposals,
      totalRevenue,
      recentDocuments
    };
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    throw error;
  }
};

module.exports = {
  getDashboardStats
};
