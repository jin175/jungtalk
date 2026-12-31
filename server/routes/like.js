
const express = require('express');
const router = express.Router();
const likeController = require('../controllers/likeController');

// 내가 좋아요한 게시글 목록
router.get('/mine', likeController.myList);

// 특정 게시글 좋아요 조회
router.get('/:postId', likeController.list);

// 좋아요 등록 / 취소
router.post('/:postId', likeController.toggle);

module.exports = router;
