const oracledb = require('oracledb');
require('dotenv').config();

let pool;

async function init() {
    try {
        pool = await oracledb.createPool({
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            connectString: process.env.DB_CONNECT_STRING
        });

        console.log('Oracle 연결 성공!');
    } catch (err) {
        console.error('Oracle 연결 실패:', err);
        throw err;
    }
}

async function getConnection() {
    return await pool.getConnection();
}

module.exports = { init, getConnection };