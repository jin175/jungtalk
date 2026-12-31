
const express = require('express');
const router = express.Router();
const bookmarkController = require('../controllers/bookmarkController');

// 내가 북마크한 게시글 목록
router.get('/', bookmarkController.list);

// 북마크 등록 / 취소
router.post('/:postId', bookmarkController.toggle);

module.exports = router;
