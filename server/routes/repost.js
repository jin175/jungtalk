
const express = require('express');
const router = express.Router();
const repostController = require('../controllers/repostController');

router.get('/:postId', repostController.status);
router.post('/:postId', repostController.toggle);

module.exports = router;
