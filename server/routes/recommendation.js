
const express = require('express');
const router = express.Router();

const recommendationController =
    require('../controllers/recommendationController');

// 내가 추천한 목록 (/: 경로보다 먼저)
router.get('/mine', recommendationController.myList);

// 전체 추천 목록
router.get('/', recommendationController.list);

// 추천 등록
router.post('/', recommendationController.add);

// 내 추천 취소
router.delete('/mine/:contentId', recommendationController.remove);

module.exports = router;
