const express = require('express');
const router = express.Router();
const documentController = require('../controllers/document.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// Protected routes (require authentication)
router.use(authMiddleware);

router.post('/', documentController.createDocument);
router.get('/', documentController.getAllDocuments);
router.get('/:id', documentController.getDocumentById);
router.get('/:id/pdf', documentController.downloadPdf);
router.get('/:id/word', documentController.downloadWord);
router.get('/:id/excel', documentController.downloadExcel);
router.put('/:id', documentController.updateDocument);
router.delete('/:id', documentController.deleteDocument);

module.exports = router;
