const express = require('express');
const router = express.Router();
const clientController = require('../controllers/client.controller');
const { authMiddleware } = require('../middlewares/auth.middleware');

// Protected routes
router.use(authMiddleware);

router.post('/', clientController.createClient);
router.get('/', clientController.getAllClients);
router.get('/:id', clientController.getClientById);
router.put('/:id', clientController.updateClient);
router.delete('/:id', clientController.deleteClient);

module.exports = router;
