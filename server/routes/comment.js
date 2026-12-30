
const express = require('express');
const router = express.Router();
const commentController = require('../controllers/commentController');

// 댓글 목록
router.get('/:postId', commentController.list);

// 댓글 작성
router.post('/:postId', commentController.add);

// 댓글 삭제
router.delete('/:commentId', commentController.remove);

module.exports = router;

