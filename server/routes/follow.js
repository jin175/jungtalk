
const express = require('express');
const router = express.Router();
const followController = require('../controllers/followController');

router.get('/:userId', followController.status);
router.post('/:userId', followController.toggle);
router.get('/:userId/followers', followController.followers);
router.get('/:userId/following', followController.following);

module.exports = router;
