
const express = require('express');
const router = express.Router();
const likeController = require('../controllers/likeController');

// 좋아요 목록
router.get('/:postId', likeController.list);

// 좋아요 등록 / 취소
router.post('/:postId', likeController.toggle);

module.exports = router;
