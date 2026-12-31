
const db = require('../db');
const jwt = require('jsonwebtoken');
const oracledb = require('oracledb');

// 로그인 사용자 확인
function getLoginUser(req) {
    const authHeader = req.headers.authorization || '';
    const [scheme, token] = authHeader.split(' ');

    if (scheme !== 'Bearer' || !token) return null;

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return decoded.userId ?? decoded.id ?? decoded.USER_ID;
    } catch (err) {
        return null;
    }
}

// 게시글 상세 조회
exports.detail = async (req, res) => {
    let conn;

    try {
        const postId = Number(req.params.postId);

        if (!Number.isInteger(postId) || postId <= 0) {
            return res.status(400).json({ message: '잘못된 게시글 번호입니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT P.POST_ID, P.USER_ID, P.TITLE,
                    DBMS_LOB.SUBSTR(P.CONTENT, 4000, 1) AS CONTENT,
                    P.IMAGE_URL, P.CREATED_AT,
                    U.NICKNAME, U.PROFILE_IMAGE,
                    C.CATEGORY_NAME
             FROM SNS_POSTS P
             LEFT JOIN SNS_USERS U ON P.USER_ID = U.USER_ID
             LEFT JOIN SNS_CATEGORIES C ON P.CATEGORY_ID = C.CATEGORY_ID
             WHERE P.POST_ID = :postId`,
            { postId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (!result.rows || result.rows.length === 0) {
            return res.status(404).json({ message: '게시글을 찾을 수 없습니다.' });
        }

        const row = result.rows[0];

        res.json({
            POST_ID: Number(row.POST_ID),
            USER_ID: Number(row.USER_ID),
            TITLE: String(row.TITLE ?? ''),
            CONTENT: String(row.CONTENT ?? ''),
            IMAGE_URL: row.IMAGE_URL ?? null,
            CREATED_AT: row.CREATED_AT instanceof Date
                ? row.CREATED_AT.toISOString()
                : String(row.CREATED_AT ?? ''),
            NICKNAME: String(row.NICKNAME ?? ''),
            PROFILE_IMAGE: row.PROFILE_IMAGE ?? null,
            CATEGORY_NAME: String(row.CATEGORY_NAME ?? '')
        });

    } catch (err) {
        console.error('[postController.detail]', err);
        res.status(500).json({ message: '게시글 상세 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 게시글 전체 목록
exports.list = async (req, res) => {
    let conn;

    try {
        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT
                P.POST_ID,
                P.USER_ID,
                P.TITLE,
                DBMS_LOB.SUBSTR(P.CONTENT, 4000, 1) AS CONTENT,
                P.IMAGE_URL,
                P.CREATED_AT,
                U.NICKNAME,
                U.PROFILE_IMAGE,
                C.CATEGORY_NAME
             FROM SNS_POSTS P
             LEFT JOIN SNS_USERS U
                ON P.USER_ID = U.USER_ID
             LEFT JOIN SNS_CATEGORIES C
                ON P.CATEGORY_ID = C.CATEGORY_ID
             ORDER BY P.CREATED_AT DESC, P.POST_ID DESC`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const list = result.rows.map(row => ({
            POST_ID: row.POST_ID,
            USER_ID: row.USER_ID,
            TITLE: row.TITLE,
            CONTENT: row.CONTENT || '',
            IMAGE_URL: row.IMAGE_URL || '',
            CREATED_AT: row.CREATED_AT,
            NICKNAME: row.NICKNAME || '',
            PROFILE_IMAGE: row.PROFILE_IMAGE || '',
            CATEGORY_NAME: row.CATEGORY_NAME || ''
        }));

        res.json(list);

    } catch (error) {
        console.error('게시글 목록 조회 오류:', error);
        res.status(500).json({
            message: '게시글 목록을 불러오지 못했습니다.'
        });

    } finally {
        if (conn) {
            try {
                await conn.close();
            } catch (error) {
                console.error(error);
            }
        }
    }
};

// 카테고리 목록
exports.categories = async (req, res) => {
    let conn;

    try {
        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT CATEGORY_ID, CATEGORY_NAME
             FROM SNS_CATEGORIES
             ORDER BY CATEGORY_ID`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json((result.rows || []).map(row => ({
            CATEGORY_ID: Number(row.CATEGORY_ID),
            CATEGORY_NAME: String(row.CATEGORY_NAME)
        })));

    } catch (err) {
        console.error('[postController.categories]', err);
        res.status(500).json({ message: '카테고리 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 게시글 작성
exports.add = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        const { categoryId, title, content, imageUrl } = req.body;

        if (!categoryId || !title?.trim() || !content?.trim()) {
            return res.status(400).json({ message: '모든 항목을 입력해 주세요.' });
        }

        if (imageUrl && !imageUrl.startsWith('https://res.cloudinary.com/')) {
            return res.status(400).json({ message: '올바른 이미지 주소가 아닙니다.' });
        }

        conn = await db.getConnection();

        await conn.execute(
            `INSERT INTO SNS_POSTS
             (USER_ID, CATEGORY_ID, TITLE, CONTENT, IMAGE_URL, CREATED_AT, UPDATED_AT)
             VALUES (:userId, :categoryId, :title, :content, :imageUrl, SYSDATE, SYSDATE)`,
            {
                userId,
                categoryId: Number(categoryId),
                title: title.trim(),
                content: content.trim(),
                imageUrl: imageUrl || null
            },
            { autoCommit: true }
        );

        res.status(201).json({ message: '게시글 작성 성공!' });

    } catch (err) {
        console.error('[postController.add]', err);
        res.status(500).json({ message: '게시글 작성 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 게시글 수정
exports.edit = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        const postId = Number(req.params.postId);
        const { categoryId, title, content, imageUrl } = req.body;

        if (!Number.isInteger(postId) || postId <= 0 ||
            !categoryId || !title?.trim() || !content?.trim()) {
            return res.status(400).json({ message: '입력값을 확인해 주세요.' });
        }

        if (imageUrl && !imageUrl.startsWith('https://res.cloudinary.com/')) {
            return res.status(400).json({ message: '올바른 이미지 주소가 아닙니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `UPDATE SNS_POSTS
             SET CATEGORY_ID = :categoryId,
                 TITLE = :title,
                 CONTENT = :content,
                 IMAGE_URL = :imageUrl,
                 UPDATED_AT = SYSDATE
             WHERE POST_ID = :postId
               AND USER_ID = :userId`,
            {
                categoryId: Number(categoryId),
                title: title.trim(),
                content: content.trim(),
                imageUrl: imageUrl || null,
                postId,
                userId
            },
            { autoCommit: true }
        );

        if (result.rowsAffected === 0) {
            return res.status(404).json({
                message: '게시글이 없거나 수정 권한이 없습니다.'
            });
        }

        res.json({ message: '게시글 수정 성공!' });

    } catch (err) {
        console.error('[postController.edit]', err);
        res.status(500).json({ message: '게시글 수정 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 게시글 삭제
exports.remove = async (req, res) => {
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

        const result = await conn.execute(
            `DELETE FROM SNS_POSTS
             WHERE POST_ID = :postId
               AND USER_ID = :userId`,
            { postId, userId },
            { autoCommit: true }
        );

        if (result.rowsAffected === 0) {
            return res.status(404).json({
                message: '게시글이 없거나 삭제 권한이 없습니다.'
            });
        }

        res.json({ message: '게시글 삭제 성공!' });

    } catch (err) {
        console.error('[postController.remove]', err);
        res.status(500).json({ message: '게시글 삭제 실패' });
    } finally {
        if (conn) await conn.close();
    }
};
