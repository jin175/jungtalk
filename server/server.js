
const express = require('express');
const cors = require('cors');
require('dotenv').config();

const db = require('./db');
const userRouter = require('./routes/user');
const postRouter = require('./routes/post');
const commentRouter = require('./routes/comment');
const likeRouter = require('./routes/like');
const followRouter = require('./routes/follow');
const repostRouter = require('./routes/repost');
const bookmarkRouter = require('./routes/bookmark');
const recommendationRouter = require('./routes/recommendation');
const uploadRouter = require('./routes/upload');

const notificationRouter = require('./routes/notification');

const app = express();

app.use(cors());
app.use(express.json());

app.use((req, res, next) => {
    console.log(`[REQ] ${req.method} ${req.originalUrl}`);
    next();
});

app.use('/api/reposts', repostRouter);
app.use('/api/comments', commentRouter);
app.use('/api/likes', likeRouter);
app.use('/api/bookmarks', bookmarkRouter);
app.use('/api/users', userRouter);
app.use('/api/posts', postRouter);
app.use('/api/follows', followRouter);
app.use('/api/recommendations', recommendationRouter);
app.use('/api/upload', uploadRouter);
app.use('/api/notifications', notificationRouter);

app.get('/', (req, res) => {
    res.send('중드톡 서버 실행 성공!');
});

app.use((req, res) => {
    res.status(404).json({ message: '요청한 경로를 찾을 수 없습니다.' });
});

app.use((err, req, res, next) => {
    console.error(err);
    res.status(err.status || 500).json({
        message: '서버 내부 오류가 발생했습니다.'
    });
});

const PORT = process.env.PORT || 3000;

async function startServer() {
    try {
        await db.init();

        const server = app.listen(PORT, () => {
            console.log(`중드톡 서버 실행 중: http://localhost:${PORT}`);
        });

        server.on('error', (err) => {
            console.error('포트 바인딩 오류:', err);
        });
    } catch (err) {
        console.error('서버 실행 실패:', err);
        process.exit(1);
    }
}

startServer();
