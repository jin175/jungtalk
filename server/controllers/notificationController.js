
const db = require('../db');
const jwt = require('jsonwebtoken');
const oracledb = require('oracledb');

// 로그인 사용자 확인
function getLoginUser(req) {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return null;

        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return decoded.userId;
    } catch (error) {
        return null;
    }
}

// 알림 목록
exports.list = async (req, res) => {
    const userId = getLoginUser(req);

    if (!userId) {
        return res.status(401).json({ message: '로그인이 필요합니다.' });
    }

    let conn;

    try {
        conn = await db.getConnection();

        const result = await conn.execute(
            `SELECT
                N.NOTIFICATION_ID,
                N.NOTIFICATION_TYPE,
                N.POST_ID,
                N.MESSAGE,
                N.IS_READ,
                N.CREATED_AT,
                U.USER_ID AS SENDER_ID,
                U.NICKNAME AS SENDER_NICKNAME,
                U.PROFILE_IMAGE AS SENDER_PROFILE_IMAGE
             FROM SNS_NOTIFICATIONS N
             JOIN SNS_USERS U
               ON N.SENDER_ID = U.USER_ID
             WHERE N.RECEIVER_ID = :userId
             ORDER BY N.CREATED_AT DESC`,
            { userId },
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json(result.rows);

    } catch (error) {
        console.error('알림 목록 오류:', error);
        res.status(500).json({ message: '알림을 불러오지 못했습니다.' });
    } finally {
        if (conn) await conn.close();
    }
};

// 알림 읽음 처리
exports.read = async (req, res) => {
    const userId = getLoginUser(req);

    if (!userId) {
        return res.status(401).json({ message: '로그인이 필요합니다.' });
    }

    let conn;

    try {
        conn = await db.getConnection();

        const result = await conn.execute(
            `UPDATE SNS_NOTIFICATIONS
             SET IS_READ = 'Y'
             WHERE NOTIFICATION_ID = :notificationId
               AND RECEIVER_ID = :userId`,
            {
                notificationId: Number(req.params.notificationId),
                userId
            },
            { autoCommit: true }
        );

        if (result.rowsAffected === 0) {
            return res.status(404).json({ message: '알림을 찾을 수 없습니다.' });
        }

        res.json({ message: '읽음 처리되었습니다.' });

    } catch (error) {
        console.error('알림 읽음 처리 오류:', error);
        res.status(500).json({ message: '읽음 처리에 실패했습니다.' });
    } finally {
        if (conn) await conn.close();
    }
};
