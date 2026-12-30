
const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');

// 게시글 목록
router.get('/', postController.list);

// 카테고리 목록
router.get('/categories', postController.categories);

// 게시글 상세
router.get('/:postId', postController.detail);

// 게시글 작성
router.post('/', postController.add);

// 게시글 수정
router.put('/:postId', postController.edit);

// 게시글 삭제
router.delete('/:postId', postController.remove);

module.exports = router;
