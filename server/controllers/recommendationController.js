
const db = require('../db');
const jwt = require('jsonwebtoken');
const oracledb = require('oracledb');

// 로그인 회원 확인
function getLoginUser(req) {
    try {
        const authHeader = req.headers.authorization || '';
        const [scheme, token] = authHeader.split(' ');

        if (scheme !== 'Bearer' || !token) return null;

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return decoded.userId ?? decoded.id ?? decoded.USER_ID ?? null;
    } catch (err) {
        return null;
    }
}

// 추천 콘텐츠 목록 조회
exports.list = async (req, res) => {
    let conn;

    try {
        const type = req.query.type;
        const userId = getLoginUser(req);

        if (type && !['DRAMA', 'MOVIE', 'ACTOR'].includes(type)) {
            return res.status(400).json({ message: '잘못된 콘텐츠 종류입니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT
                C.CONTENT_ID,
                C.CONTENT_TYPE,
                C.TITLE,
                C.DESCRIPTION,
                C.POSTER_URL,
                C.EXTERNAL_ID,
                C.CREATED_AT,
                COUNT(R.USER_ID) AS RECOMMEND_COUNT,
                CASE
                    WHEN :userId IS NOT NULL AND
                         MAX(CASE WHEN R.USER_ID = :userId2 THEN 1 ELSE 0 END) = 1
                    THEN 1
                    ELSE 0
                END AS IS_RECOMMENDED
             FROM SNS_RECOMMEND_CONTENTS C
             LEFT JOIN SNS_CONTENT_RECOMMENDATIONS R
                ON C.CONTENT_ID = R.CONTENT_ID
             WHERE (:type IS NULL OR C.CONTENT_TYPE = :type2)
             GROUP BY
                C.CONTENT_ID,
                C.CONTENT_TYPE,
                C.TITLE,
                C.DESCRIPTION,
                C.POSTER_URL,
                C.EXTERNAL_ID,
                C.CREATED_AT
             ORDER BY RECOMMEND_COUNT DESC, C.CONTENT_ID ASC`,
            {
                userId,
                userId2: userId,
                type: type || null,
                type2: type || null
            },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json(result.rows || []);

    } catch (err) {
        console.error('[recommendation.list]', err);
        res.status(500).json({ message: '추천 목록 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 내가 추천한 콘텐츠 조회
exports.myList = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT
                C.CONTENT_ID,
                C.CONTENT_TYPE,
                C.TITLE,
                C.DESCRIPTION,
                C.POSTER_URL,
                C.EXTERNAL_ID,
                R.CREATED_AT,
                (
                    SELECT COUNT(*)
                    FROM SNS_CONTENT_RECOMMENDATIONS R2
                    WHERE R2.CONTENT_ID = C.CONTENT_ID
                ) AS RECOMMEND_COUNT
             FROM SNS_CONTENT_RECOMMENDATIONS R
             JOIN SNS_RECOMMEND_CONTENTS C
                ON R.CONTENT_ID = C.CONTENT_ID
             WHERE R.USER_ID = :userId
             ORDER BY R.CREATED_AT DESC`,
            { userId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json(result.rows || []);

    } catch (err) {
        console.error('[recommendation.myList]', err);
        res.status(500).json({ message: '내 추천 목록 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 추천 콘텐츠 등록
exports.add = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        const {
            contentType,
            title,
            description,
            posterUrl,
            externalId
        } = req.body;

        if (!['DRAMA', 'MOVIE', 'ACTOR'].includes(contentType)) {
            return res.status(400).json({ message: '콘텐츠 종류를 확인해 주세요.' });
        }

        if (!title || !title.trim()) {
            return res.status(400).json({ message: '작품 또는 배우 이름을 입력해 주세요.' });
        }

        conn = await db.getConnection();

        // 이미 등록된 작품인지 확인
        let contentResult = await conn.execute(
            `SELECT CONTENT_ID
             FROM SNS_RECOMMEND_CONTENTS
             WHERE CONTENT_TYPE = :contentType
               AND LOWER(TITLE) = LOWER(:title)`,
            {
                contentType,
                title: title.trim()
            },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        let contentId;

        if (contentResult.rows.length > 0) {
            contentId = contentResult.rows[0].CONTENT_ID;

            if (posterUrl) {
                await conn.execute(
                    `UPDATE SNS_RECOMMEND_CONTENTS
             SET POSTER_URL = :posterUrl
             WHERE CONTENT_ID = :contentId`,
                    { posterUrl, contentId },
                    { autoCommit: false }
                );
            }
        } else {
            // 새로운 작품 등록
            const insertResult = await conn.execute(
                `INSERT INTO SNS_RECOMMEND_CONTENTS
                    (CONTENT_TYPE, TITLE, DESCRIPTION, POSTER_URL, EXTERNAL_ID)
                 VALUES
                    (:contentType, :title, :description, :posterUrl, :externalId)
                 RETURNING CONTENT_ID INTO :contentId`,
                {
                    contentType,
                    title: title.trim(),
                    description: description || null,
                    posterUrl: posterUrl || null,
                    externalId: externalId || null,
                    contentId: {
                        dir: oracledb.BIND_OUT,
                        type: oracledb.NUMBER
                    }
                },
                { autoCommit: false }
            );

            contentId = insertResult.outBinds.contentId[0];
        }

        // 회원 추천 등록 (같은 회원 중복 방지)
        await conn.execute(
            `INSERT INTO SNS_CONTENT_RECOMMENDATIONS
                (CONTENT_ID, USER_ID, CREATED_AT)
             VALUES
                (:contentId, :userId, SYSDATE)`,
            { contentId, userId },
            { autoCommit: false }
        );

        await conn.commit();

        res.status(201).json({
            message: '추천 등록 성공!',
            contentId
        });

    } catch (err) {
        if (conn) {
            try {
                await conn.rollback();
            } catch (rollbackErr) {
                console.error(rollbackErr);
            }
        }

        if (err.errorNum === 1) {
            return res.status(409).json({
                message: '이미 추천한 콘텐츠입니다.'
            });
        }

        console.error('[recommendation.add]', err);
        res.status(500).json({ message: '추천 등록 실패' });

    } finally {
        if (conn) await conn.close();
    }
};

// 내가 등록한 추천 취소
exports.remove = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        const contentId = Number(req.params.contentId);

        if (!Number.isInteger(contentId) || contentId <= 0) {
            return res.status(400).json({ message: '잘못된 콘텐츠 번호입니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `DELETE FROM SNS_CONTENT_RECOMMENDATIONS
             WHERE CONTENT_ID = :contentId
               AND USER_ID = :userId`,
            { contentId, userId },
            { autoCommit: true }
        );

        if (result.rowsAffected === 0) {
            return res.status(404).json({
                message: '추천 내역이 없거나 취소 권한이 없습니다.'
            });
        }

        res.json({ message: '추천 취소 성공!' });

    } catch (err) {
        console.error('[recommendation.remove]', err);
        res.status(500).json({ message: '추천 취소 실패' });
    } finally {
        if (conn) await conn.close();
    }
};
