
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

// 팔로우 상태 및 팔로워·팔로잉 수 조회
exports.status = async (req, res) => {
    let conn;

    try {
        const targetId = Number(req.params.userId);
        const loginUserId = getLoginUser(req);

        if (!Number.isInteger(targetId) || targetId <= 0) {
            return res.status(400).json({ message: '잘못된 회원 번호입니다.' });
        }

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT
                (SELECT COUNT(*) FROM SNS_FOLLOWS
                 WHERE FOLLOWING_ID = :targetId) AS FOLLOWER_COUNT,
                (SELECT COUNT(*) FROM SNS_FOLLOWS
                 WHERE FOLLOWER_ID = :targetId) AS FOLLOWING_COUNT
             FROM DUAL`,
            { targetId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        let isFollowing = false;

        if (loginUserId) {
            const check = await conn.execute(
                `SELECT COUNT(*) AS CNT
                 FROM SNS_FOLLOWS
                 WHERE FOLLOWER_ID = :loginUserId
                 AND FOLLOWING_ID = :targetId`,
                { loginUserId, targetId },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            isFollowing = check.rows[0].CNT > 0;
        }

        res.json({
            followerCount: result.rows[0].FOLLOWER_COUNT,
            followingCount: result.rows[0].FOLLOWING_COUNT,
            isFollowing
        });

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: '팔로우 정보 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 팔로우 / 취소
exports.toggle = async (req, res) => {
    let conn;

    try {
        const loginUserId = getLoginUser(req);
        const targetId = Number(req.params.userId);

        if (!loginUserId) {
            return res.status(401).json({ message: '로그인이 필요합니다.' });
        }

        if (!Number.isInteger(targetId) || targetId <= 0) {
            return res.status(400).json({ message: '잘못된 회원 번호입니다.' });
        }

        if (Number(loginUserId) === targetId) {
            return res.status(400).json({ message: '자기 자신은 팔로우할 수 없습니다.' });
        }

        conn = await db.getConnection();

        // 팔로우 대상 회원 확인
        const target = await conn.execute(
            `SELECT USER_ID FROM SNS_USERS WHERE USER_ID = :targetId`,
            { targetId }
        );

        if (target.rows.length === 0) {
            return res.status(404).json({ message: '회원을 찾을 수 없습니다.' });
        }

        // 기존 팔로우 여부 확인
        const existing = await conn.execute(
            `SELECT COUNT(*) AS CNT
             FROM SNS_FOLLOWS
             WHERE FOLLOWER_ID = :loginUserId
             AND FOLLOWING_ID = :targetId`,
            { loginUserId, targetId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        let isFollowing;

        if (existing.rows[0].CNT > 0) {
            // 팔로우 취소
            await conn.execute(
                `DELETE FROM SNS_FOLLOWS
                 WHERE FOLLOWER_ID = :loginUserId
                 AND FOLLOWING_ID = :targetId`,
                { loginUserId, targetId }
            );

            isFollowing = false;

        } else {
            // 팔로우 등록
            await conn.execute(
                `INSERT INTO SNS_FOLLOWS
                 (FOLLOWER_ID, FOLLOWING_ID, CREATED_AT)
                 VALUES (:loginUserId, :targetId, SYSDATE)`,
                { loginUserId, targetId }
            );

            // 팔로우한 회원의 닉네임 조회
            const sender = await conn.execute(
                `SELECT NICKNAME
                 FROM SNS_USERS
                 WHERE USER_ID = :loginUserId`,
                { loginUserId },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );

            const nickname = sender.rows[0]?.NICKNAME || '회원';

            // 상대방에게 팔로우 알림 저장
            await conn.execute(
                `INSERT INTO SNS_NOTIFICATIONS
                 (RECEIVER_ID, SENDER_ID, NOTIFICATION_TYPE,
                  MESSAGE, IS_READ, CREATED_AT)
                 VALUES
                 (:targetId, :loginUserId, 'FOLLOW',
                  :message, 'N', SYSDATE)`,
                {
                    targetId,
                    loginUserId,
                    message: `${nickname}님이 회원님을 팔로우했습니다.`
                }
            );

            isFollowing = true;
        }

        await conn.commit();

        res.json({
            message: isFollowing ? '팔로우했습니다.' : '팔로우를 취소했습니다.',
            isFollowing
        });

    } catch (err) {
        console.error(err);
        if (conn) await conn.rollback();
        res.status(500).json({ message: '팔로우 처리 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 나를 팔로우하는 회원
exports.followers = async (req, res) => {
    let conn;

    try {
        const targetId = Number(req.params.userId);

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT U.USER_ID, U.NICKNAME
             FROM SNS_FOLLOWS F
             JOIN SNS_USERS U ON F.FOLLOWER_ID = U.USER_ID
             WHERE F.FOLLOWING_ID = :targetId
             ORDER BY F.CREATED_AT DESC`,
            { targetId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json(result.rows);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: '팔로워 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};

// 내가 팔로우하는 회원
exports.following = async (req, res) => {
    let conn;

    try {
        const targetId = Number(req.params.userId);

        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT U.USER_ID, U.NICKNAME
             FROM SNS_FOLLOWS F
             JOIN SNS_USERS U ON F.FOLLOWING_ID = U.USER_ID
             WHERE F.FOLLOWER_ID = :targetId
             ORDER BY F.CREATED_AT DESC`,
            { targetId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json(result.rows);

    } catch (err) {
        console.error(err);
        res.status(500).json({ message: '팔로잉 조회 실패' });
    } finally {
        if (conn) await conn.close();
    }
};
