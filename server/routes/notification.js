
const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');

router.get('/', notificationController.list);
router.put('/:notificationId/read', notificationController.read);

module.exports = router;
