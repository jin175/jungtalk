
const db = require('../db');
const jwt = require('jsonwebtoken');
const oracledb = require('oracledb');

// 로그인 사용자 확인
function getLoginUser(req) {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) {
        return null;
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded.userId ?? decoded.id ?? decoded.USER_ID;
}

// 댓글 목록 조회
exports.list = async (req, res) => {
    let conn;

    try {
        const postId = Number(req.params.postId);

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.status(400).json({ message: '잘못된 게시글 번호입니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT C.COMMENT_ID, C.POST_ID, C.CONTENT,
                    C.CREATED_AT, C.USER_ID, U.NICKNAME
             FROM SNS_COMMENTS C
             LEFT JOIN SNS_USERS U ON C.USER_ID = U.USER_ID
             WHERE C.POST_ID = :postId
             ORDER BY C.CREATED_AT ASC, C.COMMENT_ID ASC`,
            { postId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const comments = (result.rows || []).map(row => ({
            COMMENT_ID: Number(row.COMMENT_ID),
            POST_ID: Number(row.POST_ID),
            USER_ID: Number(row.USER_ID),
            CONTENT: String(row.CONTENT ?? ''),
            NICKNAME: String(row.NICKNAME ?? ''),
            CREATED_AT: row.CREATED_AT instanceof Date
                ? row.CREATED_AT.toISOString()
                : String(row.CREATED_AT ?? '')
        }));

        res.json(comments);

    } catch (err) {
        console.error('[commentController.list]', err);
        res.status(500).json({ message: '댓글 목록 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 댓글 작성
exports.add = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        const postId = Number(req.params.postId);
        const { content } = req.body;

        if (!Number.isInteger(postId) || postId <= 0 ||
            !content?.trim() || content.trim().length > 2000) {
            return res.status(400).json({ message: '댓글 내용을 확인해 주세요.' });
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

        await conn.execute(
            `INSERT INTO SNS_COMMENTS
             (POST_ID, USER_ID, CONTENT, CREATED_AT, UPDATED_AT)
             VALUES (:postId, :userId, :content, SYSDATE, SYSDATE)`,
            {
                postId,
                userId,
                content: content.trim()
            },
            { autoCommit: true }
        );

        res.status(201).json({ message: '댓글 작성 성공!' });

    } catch (err) {
        console.error('[commentController.add]', err);

        if (err.name === 'JsonWebTokenError' ||
            err.name === 'TokenExpiredError') {
            return res.status(401).json({ message: '로그인이 만료되었습니다.' });
        }

        res.status(500).json({ message: '댓글 작성 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 댓글 삭제
exports.remove = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        const commentId = Number(req.params.commentId);

        if (!Number.isInteger(commentId) || commentId <= 0) {
            return res.status(400).json({ message: '잘못된 댓글 번호입니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `DELETE FROM SNS_COMMENTS
             WHERE COMMENT_ID = :commentId
               AND USER_ID = :userId`,
            { commentId, userId },
            { autoCommit: true }
        );

        if (result.rowsAffected === 0) {
            return res.status(404).json({
                message: '댓글이 없거나 삭제 권한이 없습니다.'
            });
        }

        res.json({ message: '댓글 삭제 성공!' });

    } catch (err) {
        console.error('[commentController.remove]', err);

        if (err.name === 'JsonWebTokenError' ||
            err.name === 'TokenExpiredError') {
            return res.status(401).json({ message: '로그인이 만료되었습니다.' });
        }

        res.status(500).json({ message: '댓글 삭제 실패' });
    } finally {
        if (conn) await conn.close();
    }
};
