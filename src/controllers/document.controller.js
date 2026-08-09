const documentDbService = require('../services/document.service');
const documentGeneratorService = require('../services/documentGenerator.service');
const userService = require('../services/user.service');
const numberToWords = require('number-to-words');

const createDocument = async (req, res) => {
  try {
    const docData = req.body;
    
    if (!docData.amount_in_words && docData.grand_total) {
      const words = numberToWords.toWords(docData.grand_total);
      // Capitalize first letter and format
      const capitalizedWords = words.charAt(0).toUpperCase() + words.slice(1);
      docData.amount_in_words = capitalizedWords;
    }

    const doc = await documentDbService.createDocument(docData);
    res.status(201).json({ success: true, data: doc });
  } catch (error) {
    console.error('Error creating document:', error);
    res.status(500).json({ success: false, message: 'Failed to create document' });
  }
};

const getAllDocuments = async (req, res) => {
  try {
    const type = req.query.type;
    const docs = await documentDbService.getAllDocuments(type);
    res.status(200).json({ success: true, data: docs });
  } catch (error) {
    console.error('Error fetching documents:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch documents' });
  }
};

const getDocumentById = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await documentDbService.getDocumentById(id);
    
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }
    
    res.status(200).json({ success: true, data: doc });
  } catch (error) {
    console.error('Error fetching document:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch document' });
  }
};

const updateDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const docData = req.body;
    
    if (!docData.amount_in_words && docData.grand_total) {
      const words = numberToWords.toWords(docData.grand_total);
      const capitalizedWords = words.charAt(0).toUpperCase() + words.slice(1);
      docData.amount_in_words = capitalizedWords;
    }
    
    const doc = await documentDbService.updateDocument(id, docData);
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }
    
    res.status(200).json({ success: true, data: doc });
  } catch (error) {
    console.error('Error updating document:', error);
    res.status(500).json({ success: false, message: 'Failed to update document' });
  }
};

const deleteDocument = async (req, res) => {
  try {
    const { id } = req.params;
    const success = await documentDbService.deleteDocument(id);
    
    if (!success) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }
    
    res.status(200).json({ success: true, message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({ success: false, message: 'Failed to delete document' });
  }
};

const downloadPdf = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await documentDbService.getDocumentById(id);
    
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    if (req.user && req.user.id) {
      const user = await userService.findUserById(req.user.id);
      doc.generated_by = user ? user.name : 'Unknown';
      doc.generator = user;
    } else {
      doc.generated_by = 'Unknown';
      doc.generator = null;
    }
    
    const pdfBuffer = await documentGeneratorService.generatePdf(doc);
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${doc.bill_no || doc.invoice_no || 'document'}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Error generating PDF:', error);
    require('fs').appendFileSync('pdf_error.log', (error.stack || error) + '\n');
    res.status(500).json({ success: false, message: 'Failed to generate PDF' });
  }
};

const downloadWord = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await documentDbService.getDocumentById(id);
    
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    if (req.user && req.user.id) {
      const user = await userService.findUserById(req.user.id);
      doc.generated_by = user ? user.name : 'Unknown';
      doc.generator = user;
    } else {
      doc.generated_by = 'Unknown';
      doc.generator = null;
    }
    
    const wordBuffer = await documentGeneratorService.generateWord(doc);
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    res.setHeader('Content-Disposition', `attachment; filename="${doc.bill_no || doc.invoice_no || 'document'}.docx"`);
    res.send(wordBuffer);
  } catch (error) {
    console.error('Error generating Word:', error);
    res.status(500).json({ success: false, message: 'Failed to generate Word document' });
  }
};

const downloadExcel = async (req, res) => {
  try {
    const { id } = req.params;
    const doc = await documentDbService.getDocumentById(id);
    
    if (!doc) {
      return res.status(404).json({ success: false, message: 'Document not found' });
    }

    if (req.user && req.user.id) {
      const user = await userService.findUserById(req.user.id);
      doc.generated_by = user ? user.name : 'Unknown';
      doc.generator = user;
    } else {
      doc.generated_by = 'Unknown';
      doc.generator = null;
    }
    
    const excelBuffer = await documentGeneratorService.generateExcel(doc);
    
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${doc.bill_no || doc.invoice_no || 'document'}.xlsx"`);
    res.send(excelBuffer);
  } catch (error) {
    console.error('Error generating Excel:', error);
    res.status(500).json({ success: false, message: 'Failed to generate Excel document' });
  }
};

module.exports = {
  createDocument,
  getAllDocuments,
  getDocumentById,
  updateDocument,
  deleteDocument,
  downloadPdf,
  downloadWord,
  downloadExcel
};
