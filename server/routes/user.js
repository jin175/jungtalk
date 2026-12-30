const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

router.post('/join', userController.join);
router.post('/login', userController.login);

// 마이페이지
router.get('/my-posts', userController.myPosts);
router.get('/my-likes', userController.myLikes);
router.get('/my-reposts', userController.myReposts);

router.get('/:userId/profile', userController.profile);

module.exports = router;