
const jwt = require('jsonwebtoken');
const oracledb = require('oracledb');
const db = require('../db');

// 로그인 사용자 확인
function getLoginUser(req) {
    try {
        const auth = req.headers.authorization;

        if (!auth || !auth.startsWith('Bearer ')) return null;

        const token = auth.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        return decoded.userId;
    } catch (err) {
        return null;
    }
}

// 리포스트 상태 및 개수 조회
exports.status = async (req, res) => {
    let conn;

    try {
        const postId = Number(req.params.postId);
        const userId = getLoginUser(req);

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.status(400).json({ message: '잘못된 게시글 번호입니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT COUNT(*) AS REPOST_COUNT
             FROM SNS_REPOSTS
             WHERE POST_ID = :postId`,
            { postId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        let isReposted = false;

        if (userId) {
            const check = await conn.execute(
                `SELECT COUNT(*) AS CNT
                 FROM SNS_REPOSTS
                 WHERE POST_ID = :postId
                 AND USER_ID = :userId`,
                { postId, userId },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            isReposted = check.rows[0].CNT > 0;
        }

        res.json({
            repostCount: result.rows[0].REPOST_COUNT,
            isReposted
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: '리포스트 정보 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 리포스트 / 취소
exports.toggle = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);
        const postId = Number(req.params.postId);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.status(400).json({ message: '잘못된 게시글 번호입니다.' });
        }

        conn = await db.getConnection();

        const post = await conn.execute(
            `SELECT POST_ID FROM SNS_POSTS WHERE POST_ID = :postId`,
            { postId }
        );

        if (post.rows.length === 0) {
            return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
        }

        const existing = await conn.execute(
            `SELECT COUNT(*) AS CNT
             FROM SNS_REPOSTS
             WHERE POST_ID = :postId
             AND USER_ID = :userId`,
            { postId, userId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        let isReposted;

        if (existing.rows[0].CNT > 0) {
            await conn.execute(
                `DELETE FROM SNS_REPOSTS
                 WHERE POST_ID = :postId
                 AND USER_ID = :userId`,
                { postId, userId }
            );

            isReposted = false;
        } else {
            await conn.execute(
                `INSERT INTO SNS_REPOSTS
                 (POST_ID, USER_ID, CREATED_AT)
                 VALUES (:postId, :userId, SYSDATE)`,
                { postId, userId }
            );

            isReposted = true;
        }

        await conn.commit();

        const count = await conn.execute(
            `SELECT COUNT(*) AS REPOST_COUNT
             FROM SNS_REPOSTS
             WHERE POST_ID = :postId`,
            { postId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({
            message: isReposted ? '리포스트했습니다.' : '리포스트를 취소했습니다.',
            isReposted,
            repostCount: count.rows[0].REPOST_COUNT
        });

    } catch (err) {
        console.error(err);
        if (conn) await conn.rollback();
        res.status(500).json({ message: '리포스트 처리 실패' });
    } finally {
        if (conn) await conn.close();
    }
};
