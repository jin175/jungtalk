
const oracledb = require('oracledb');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');

// 로그인 사용자 확인
function getLoginUser(req) {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return null;
    }

    try {
        const token = authHeader.split(' ')[1];
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return decoded.userId;
    } catch (err) {
        return null;
    }
}

// 회원가입
exports.join = async (req, res) => {
    let conn;

    try {
        const { loginId, password, nickname } = req.body;

        if (!loginId || !password || !nickname) {
            return res.status(400).json({ message: '모든 항목을 입력해 주세요.' });
        }

        if (password.length < 4) {
            return res.status(400).json({ message: '비밀번호는 4자 이상이어야 합니다.' });
        }

        conn = await db.getConnection();

        const check = await conn.execute(
            `SELECT USER_ID FROM SNS_USERS WHERE LOGIN_ID = :loginId`,
            { loginId }
        );

        if (check.rows.length > 0) {
            return res.status(409).json({ message: '이미 사용 중인 아이디입니다.' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        await conn.execute(
            `INSERT INTO SNS_USERS
             (LOGIN_ID, PASSWORD, NICKNAME, CREATED_AT)
             VALUES (:loginId, :password, :nickname, SYSDATE)`,
            { loginId, password: hashedPassword, nickname }
        );

        await conn.commit();

        res.status(201).json({ message: '회원가입 성공!' });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: '회원가입 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 로그인
exports.login = async (req, res) => {
    let conn;

    try {
        const { loginId, password } = req.body;

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT USER_ID, LOGIN_ID, PASSWORD, NICKNAME, PROFILE_IMAGE
             FROM SNS_USERS
             WHERE LOGIN_ID = :loginId`,
            { loginId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ message: '아이디 또는 비밀번호가 틀렸습니다.' });
        }

        const user = result.rows[0];
        const match = await bcrypt.compare(password, user.PASSWORD);

        if (!match) {
            return res.status(401).json({ message: '아이디 또는 비밀번호가 틀렸습니다.' });
        }

        const token = jwt.sign(
            { userId: user.USER_ID },
            process.env.JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.json({
            message: '로그인 성공!',
            token,
            user: {
                userId: user.USER_ID,
                loginId: user.LOGIN_ID,
                nickname: user.NICKNAME,
                profileImage: user.PROFILE_IMAGE
            }
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: '로그인 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 내가 작성한 게시글
exports.myPosts = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT
                P.POST_ID,
                P.TITLE,
                P.CREATED_AT,
                P.IMAGE_URL,
                U.NICKNAME,
                U.PROFILE_IMAGE,
                C.CATEGORY_NAME
             FROM SNS_POSTS P
             JOIN SNS_USERS U ON P.USER_ID = U.USER_ID
             JOIN SNS_CATEGORIES C ON P.CATEGORY_ID = C.CATEGORY_ID
             WHERE P.USER_ID = :userId
             ORDER BY P.CREATED_AT DESC`,
            { userId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json(result.rows);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: '내 게시글 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 내가 좋아요 누른 게시글
exports.myLikes = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT
                P.POST_ID,
                P.TITLE,
                P.CREATED_AT,
                P.IMAGE_URL,
                U.NICKNAME,
                U.PROFILE_IMAGE,
                C.CATEGORY_NAME
             FROM SNS_POST_LIKES L
             JOIN SNS_POSTS P ON L.POST_ID = P.POST_ID
             JOIN SNS_USERS U ON P.USER_ID = U.USER_ID
             JOIN SNS_CATEGORIES C ON P.CATEGORY_ID = C.CATEGORY_ID
             WHERE L.USER_ID = :userId
             ORDER BY L.CREATED_AT DESC`,
            { userId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json(result.rows);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: '좋아요 게시글 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 내가 리포스트한 게시글
exports.myReposts = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT
                P.POST_ID,
                P.TITLE,
                P.CREATED_AT,
                P.IMAGE_URL,
                U.NICKNAME,
                U.PROFILE_IMAGE,
                C.CATEGORY_NAME,
                R.CREATED_AT AS REPOSTED_AT
             FROM SNS_POST_REPOSTS R
             JOIN SNS_POSTS P ON R.POST_ID = P.POST_ID
             JOIN SNS_USERS U ON P.USER_ID = U.USER_ID
             JOIN SNS_CATEGORIES C ON P.CATEGORY_ID = C.CATEGORY_ID
             WHERE R.USER_ID = :userId
             ORDER BY R.CREATED_AT DESC`,
            { userId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json(result.rows);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: '리포스트 게시글 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 프로필 이미지 저장
exports.updateProfileImage = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        const { imageUrl } = req.body;

        if (!imageUrl || !imageUrl.startsWith('https://res.cloudinary.com/')) {
            return res.status(400).json({ message: '올바른 이미지 주소가 아닙니다.' });
        }

        conn = await db.getConnection();

        await conn.execute(
            `UPDATE SNS_USERS
             SET PROFILE_IMAGE = :imageUrl
             WHERE USER_ID = :userId`,
            { imageUrl, userId }
        );

        await conn.commit();

        res.json({
            success: true,
            message: '프로필 이미지가 변경되었습니다.',
            profileImage: imageUrl
        });

    } catch (err) {
        console.error('프로필 이미지 저장 오류:', err);
        res.status(500).json({ message: '프로필 이미지 저장 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 다른 사용자 프로필 조회
exports.profile = async (req, res) => {
    let conn;

    try {
        const userId = Number(req.params.userId);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                success: false,
                message: '올바르지 않은 사용자 번호입니다.'
            });
        }

        conn = await db.getConnection();

        const userResult = await conn.execute(
            `SELECT USER_ID, NICKNAME, PROFILE_IMAGE, BANNER_IMAGE, CREATED_AT
             FROM SNS_USERS
             WHERE USER_ID = :userId`,
            { userId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: '사용자를 찾을 수 없습니다.'
            });
        }

        const postResult = await conn.execute(
            `SELECT
                P.POST_ID,
                P.TITLE,
                P.CREATED_AT,
                P.IMAGE_URL,
                U.NICKNAME,
                U.PROFILE_IMAGE,
                C.CATEGORY_NAME
             FROM SNS_POSTS P
             JOIN SNS_USERS U ON P.USER_ID = U.USER_ID
             JOIN SNS_CATEGORIES C ON P.CATEGORY_ID = C.CATEGORY_ID
             WHERE P.USER_ID = :userId
             ORDER BY P.CREATED_AT DESC`,
            { userId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json({
            success: true,
            user: userResult.rows[0],
            posts: postResult.rows
        });

    } catch (error) {
        console.error('프로필 조회 오류:', error);
        res.status(500).json({ success: false, message: '프로필 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};


// 배너 이미지 저장
exports.updateBannerImage = async (req, res) => {
    let conn;

    try {
        const userId = getLoginUser(req);

        if (!userId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        const { imageUrl } = req.body;

        if (!imageUrl || !imageUrl.startsWith('https://res.cloudinary.com/')) {
            return res.status(400).json({ message: '올바른 이미지 주소가 아닙니다.' });
        }

        conn = await db.getConnection();

        await conn.execute(
            `UPDATE SNS_USERS
             SET BANNER_IMAGE = :imageUrl
             WHERE USER_ID = :userId`,
            { imageUrl, userId }
        );

        await conn.commit();

        res.json({
            success: true,
            message: '배너 이미지가 변경되었습니다.',
            bannerImage: imageUrl
        });

    } catch (err) {
        console.error('배너 이미지 저장 오류:', err);
        res.status(500).json({ message: '배너 이미지 저장 실패' });
    } finally {
        if (conn) await conn.close();
    }
};
