
const db = require('../db');
const jwt = require('jsonwebtoken');
const oracledb = require('oracledb');

function getLoginUser(req) {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) return null;

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded.userId ?? decoded.id ?? decoded.USER_ID;
}

// 좋아요 조회
exports.list = async (req, res) => {
    let conn;

    try {
        const postId = Number(req.params.postId);

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.status(400).json({ message: '잘못된 게시글 번호입니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT USER_ID
             FROM SNS_POST_LIKES
             WHERE POST_ID = :postId`,
            { postId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const userId = req.headers.authorization
            ? getLoginUser(req)
            : null;

        res.json({
            count: result.rows.length,
            liked: userId
                ? result.rows.some(row => String(row.USER_ID) === String(userId))
                : false
        });

    } catch (err) {
        console.error('[likeController.list]', err);
        res.status(500).json({ message: '좋아요 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 좋아요 등록 / 취소
exports.toggle = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        const postId = Number(req.params.postId);

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.status(400).json({ message: '잘못된 게시글 번호입니다.' });
        }

        conn = await db.getConnection();

        const postResult = await conn.execute(
            `SELECT POST_ID FROM SNS_POSTS WHERE POST_ID = :postId`,
            { postId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!postResult.rows.length) {
            return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
        }

        const existing = await conn.execute(
            `SELECT POST_ID
             FROM SNS_POST_LIKES
             WHERE POST_ID = :postId AND USER_ID = :userId`,
            { postId, userId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        let liked;

        if (existing.rows.length > 0) {
            await conn.execute(
                `DELETE FROM SNS_POST_LIKES
                 WHERE POST_ID = :postId AND USER_ID = :userId`,
                { postId, userId },
                { autoCommit: true }
            );
            liked = false;
        } else {
            await conn.execute(
                `INSERT INTO SNS_POST_LIKES (POST_ID, USER_ID, CREATED_AT)
                 VALUES (:postId, :userId, SYSDATE)`,
                { postId, userId },
                { autoCommit: true }
            );
            liked = true;
        }

        const countResult = await conn.execute(
            `SELECT COUNT(*) AS CNT
             FROM SNS_POST_LIKES
             WHERE POST_ID = :postId`,
            { postId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({
            liked,
            count: Number(countResult.rows[0].CNT)
        });

    } catch (err) {
        console.error('[likeController.toggle]', err);

        if (err.name === 'JsonWebTokenError' ||
            err.name === 'TokenExpiredError') {
            return res.status(401).json({ message: '로그인이 만료되었습니다.' });
        }

        res.status(500).json({ message: '좋아요 처리 실패' });
    } finally {
        if (conn) await conn.close();
    }
};
