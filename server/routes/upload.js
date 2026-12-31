console.log('🔥 upload.js 파일 불러옴!');

const express = require('express');
const router = express.Router();

const multer = require('multer');
const jwt = require('jsonwebtoken');
const cloudinary = require('../config/cloudinary');

const storage = multer.memoryStorage();

const upload = multer({
    storage,
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {
        if (!file.mimetype.startsWith('image/')) {
            return callback(new Error('이미지 파일만 업로드할 수 있습니다.'));
        }

        callback(null, true);
    }
});

// 로그인 확인
function checkLogin(req, res, next) {
    try {
        const authHeader = req.headers.authorization || '';
        const [scheme, token] = authHeader.split(' ');

        if (scheme !== 'Bearer' || !token) {
            return res.status(401).json({
                message: '로그인이 필요합니다.'
            });
        }

        console.log('[upload] 토큰 확인:', !!token, 'JWT_SECRET 확인:', !!process.env.JWT_SECRET);
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.userId = decoded.userId ?? decoded.id ?? decoded.USER_ID;

        if (!req.userId) {
            return res.status(401).json({
                message: '유효하지 않은 토큰입니다.'
            });
        }

        next();

    } catch (err) {
        return res.status(401).json({
            message: '로그인이 만료되었습니다.'
        });
    }
}

// 이미지 업로드
router.post('/', (req, res, next) => {
    console.log('[upload] 로그인 확인 시작');
    next();
}, checkLogin, (req, res, next) => {
    console.log('[upload] 로그인 확인 통과');
    next();
}, upload.single('image'), async (req, res) => {
    try {
        console.log('[upload] 업로드 시작');
        console.log('[upload] 파일:', req.file ? req.file.originalname : '파일 없음');
        console.log('[upload] Cloudinary 설정:', {
            cloudName: !!process.env.CLOUDINARY_CLOUD_NAME,
            apiKey: !!process.env.CLOUDINARY_API_KEY,
            apiSecret: !!process.env.CLOUDINARY_API_SECRET
        });
        if (!req.file) {
            return res.status(400).json({
                message: '업로드할 이미지를 선택해 주세요.'
            });
        }

        const type = req.body.type || 'post';

        const folders = {
            post: 'jungtalk/posts',
            profile: 'jungtalk/profiles'
        };

        if (!folders[type]) {
            return res.status(400).json({
                message: '잘못된 이미지 유형입니다.'
            });
        }

        const result = await new Promise((resolve, reject) => {
            const stream = cloudinary.uploader.upload_stream(
                {
                    folder: folders[type],
                    resource_type: 'image'
                },
                (error, result) => {
                    if (error) reject(error);
                    else resolve(result);
                }
            );

            stream.end(req.file.buffer);
        });

        res.status(201).json({
            message: '이미지 업로드 성공!',
            imageUrl: result.secure_url,
            publicId: result.public_id
        });

    } catch (err) {
        console.error('[upload]', err);

        res.status(500).json({
            message: '이미지 업로드 실패'
        });
    }
});

module.exports = router;