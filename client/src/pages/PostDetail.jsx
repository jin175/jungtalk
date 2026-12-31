import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
    Box, Paper, Typography, Button,
    Chip, CircularProgress, TextField, Divider
} from '@mui/material';

import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import RepeatRoundedIcon from '@mui/icons-material/RepeatRounded';

function PostDetail() {
    const { postId } = useParams();
    const navigate = useNavigate();

    const [post, setPost] = useState(null);
    const [comments, setComments] = useState([]);
    const [commentContent, setCommentContent] = useState('');
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');

    const [likeCount, setLikeCount] = useState(0);
    const [liked, setLiked] = useState(false);

    const [repostCount, setRepostCount] = useState(0);
    const [isReposted, setIsReposted] = useState(false);

    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    // 게시글 조회
    async function fetchPost() {
        const res = await fetch(
            `http://localhost:3000/api/posts/${postId}`
        );

        if (!res.ok) throw new Error('게시글 조회 실패');

        setPost(await res.json());
    }

    // 댓글 목록 조회
    async function fetchComments() {
        const res = await fetch(
            `http://localhost:3000/api/comments/${postId}`
        );

        if (!res.ok) throw new Error('댓글 조회 실패');

        setComments(await res.json());
    }

    // 좋아요 조회
    async function fetchLikes() {
        const res = await fetch(
            `http://localhost:3000/api/likes/${postId}`,
            {
                headers: token
                    ? { Authorization: `Bearer ${token}` }
                    : {}
            }
        );

        if (!res.ok) throw new Error('좋아요 조회 실패');

        const data = await res.json();

        setLikeCount(data.count);
        setLiked(data.liked);
    }

    // 좋아요 등록 / 취소
    async function handleLike() {
        if (!token) {
            alert('로그인이 필요합니다.');
            return;
        }

        try {
            const res = await fetch(
                `http://localhost:3000/api/likes/${postId}`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            setLiked(data.liked);
            setLikeCount(data.count);

        } catch (err) {
            alert(err.message || '좋아요 처리 실패');
        }
    }

    // 리포스트 조회
    async function fetchReposts() {
        const res = await fetch(
            `http://localhost:3000/api/reposts/${postId}`,
            {
                headers: token
                    ? { Authorization: `Bearer ${token}` }
                    : {}
            }
        );

        if (!res.ok) throw new Error('리포스트 조회 실패');

        const data = await res.json();

        setRepostCount(data.repostCount);
        setIsReposted(data.isReposted);
    }

    // 리포스트 등록 / 취소
    async function handleRepost() {
        if (!token) {
            alert('로그인이 필요합니다.');
            return;
        }

        try {
            const res = await fetch(
                `http://localhost:3000/api/reposts/${postId}`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            setIsReposted(data.isReposted);
            setRepostCount(data.repostCount);

        } catch (err) {
            alert(err.message || '리포스트 처리 실패');
        }
    }

    // 데이터 불러오기
    useEffect(() => {
        async function loadData() {
            try {
                await Promise.all([
                    fetchPost(),
                    fetchComments(),
                    fetchLikes(),
                    fetchReposts()
                ]);
            } catch {
                setMessage('게시글 또는 댓글을 불러오지 못했습니다.');
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, [postId]);

    // 게시글 삭제
    async function handleDelete() {
        if (!window.confirm('정말 삭제하시겠습니까?')) return;

        try {
            const res = await fetch(
                `http://localhost:3000/api/posts/${postId}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            alert('게시글이 삭제되었습니다.');
            navigate('/posts');

        } catch (err) {
            alert(err.message);
        }
    }

    // 댓글 작성
    async function handleCommentAdd(e) {
        e.preventDefault();

        if (!commentContent.trim()) {
            alert('댓글 내용을 입력해 주세요.');
            return;
        }

        try {
            const res = await fetch(
                `http://localhost:3000/api/comments/${postId}`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({
                        content: commentContent
                    })
                }
            );

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            setCommentContent('');
            await fetchComments();

        } catch (err) {
            alert(err.message);
        }
    }

    // 댓글 삭제
    async function handleCommentDelete(commentId) {
        if (!window.confirm('댓글을 삭제하시겠습니까?')) return;

        try {
            const res = await fetch(
                `http://localhost:3000/api/comments/${commentId}`,
                {
                    method: 'DELETE',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            await fetchComments();

        } catch (err) {
            alert(err.message);
        }
    }

    // 날짜 및 시간 표시 함수
    function formatDate(value) {
        if (!value) return '';

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return '';

        return date.toLocaleString('ko-KR');
    }

    if (loading) {
        return (
            <Box sx={{ p: 5, textAlign: 'center' }}>
                <CircularProgress />
            </Box>
        );
    }

    if (message) {
        return (
            <Typography color="error" sx={{ p: 3 }}>
                {message}
            </Typography>
        );
    }

    return (
        <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>

            <Button component={Link} to="/posts">
                ← 목록으로
            </Button>

            {/* 게시글 영역 */}
            {post && (
                <Paper sx={{ p: 4, mt: 2 }}>

                    <Chip
                        label={post.CATEGORY_NAME}
                        sx={{ mb: 2 }}
                    />

                    <Typography variant="h4" fontWeight="bold" mb={2}>
                        {post.TITLE}
                    </Typography>

                    <Typography color="text.secondary" mb={1}>
                        작성자:{' '}
                        <Link
                            to={`/users/${post.USER_ID}`}
                            style={{
                                color: '#6657e8',
                                textDecoration: 'none',
                                fontWeight: 'bold'
                            }}
                        >
                            {post.NICKNAME}
                        </Link>
                    </Typography>

                    {/* 게시글 작성 날짜와 시간 */}
                    <Typography
                        variant="body2"
                        color="text.secondary"
                        mb={3}
                    >
                        작성일: {formatDate(post.CREATED_AT)}
                    </Typography>

                    <Divider />

                    <Box sx={{ py: 3, minHeight: 150 }}>
                        <Typography sx={{ whiteSpace: 'pre-wrap' }}>
                            {post.CONTENT}
                        </Typography>
                    </Box>

                    {/* 좋아요 / 리포스트 */}
                    <Box sx={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 2,
                        mb: 3
                    }}>
                        <Button
                            onClick={handleLike}
                            color="error"
                            startIcon={
                                liked
                                    ? <FavoriteIcon />
                                    : <FavoriteBorderIcon />
                            }
                        >
                            좋아요 {likeCount}
                        </Button>

                        <Button
                            onClick={handleRepost}
                            color={isReposted ? 'success' : 'inherit'}
                            startIcon={<RepeatRoundedIcon />}
                            sx={{
                                fontWeight: isReposted ? 'bold' : 'normal'
                            }}
                        >
                            리포스트 {repostCount}
                        </Button>
                    </Box>

                    {/* 본인 게시글만 수정 / 삭제 표시 */}
                    {token && user &&
                        String(user.userId) === String(post.USER_ID) && (
                            <Box sx={{ display: 'flex', gap: 1 }}>
                                <Button
                                    variant="contained"
                                    onClick={() =>
                                        navigate(`/posts/${postId}/edit`)
                                    }
                                >
                                    수정
                                </Button>

                                <Button
                                    variant="outlined"
                                    color="error"
                                    onClick={handleDelete}
                                >
                                    삭제
                                </Button>
                            </Box>
                        )}

                </Paper>
            )}

            {/* 댓글 영역 */}
            <Paper sx={{ p: 3, mt: 3 }}>

                <Typography variant="h6" fontWeight="bold" mb={2}>
                    댓글 {comments.length}개
                </Typography>

                {token ? (
                    <Box
                        component="form"
                        onSubmit={handleCommentAdd}
                        sx={{ mb: 3 }}
                    >
                        <TextField
                            fullWidth
                            multiline
                            minRows={2}
                            placeholder="댓글을 입력해 주세요."
                            value={commentContent}
                            onChange={e =>
                                setCommentContent(e.target.value)
                            }
                            inputProps={{ maxLength: 2000 }}
                        />

                        <Box sx={{
                            display: 'flex',
                            justifyContent: 'flex-end',
                            mt: 1
                        }}>
                            <Button type="submit" variant="contained">
                                댓글 작성
                            </Button>
                        </Box>
                    </Box>
                ) : (
                    <Typography color="text.secondary" mb={2}>
                        댓글을 작성하려면 로그인해 주세요.
                    </Typography>
                )}

                <Divider />

                {comments.length === 0 ? (
                    <Typography
                        color="text.secondary"
                        textAlign="center"
                        py={3}
                    >
                        아직 댓글이 없습니다.
                    </Typography>
                ) : (
                    comments.map(comment => (
                        <Box
                            key={comment.COMMENT_ID}
                            sx={{ py: 2 }}
                        >

                            <Box sx={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center'
                            }}>
                                <Typography fontWeight="bold">
                                    {comment.NICKNAME}
                                </Typography>

                                {/* 본인 댓글만 삭제 버튼 표시 */}
                                {token && user &&
                                    String(user.userId) ===
                                    String(comment.USER_ID) && (
                                        <Button
                                            size="small"
                                            color="error"
                                            onClick={() =>
                                                handleCommentDelete(
                                                    comment.COMMENT_ID
                                                )
                                            }
                                        >
                                            삭제
                                        </Button>
                                    )}
                            </Box>

                            <Typography sx={{
                                whiteSpace: 'pre-wrap',
                                mt: 1
                            }}>
                                {comment.CONTENT}
                            </Typography>

                            <Typography
                                variant="caption"
                                color="text.secondary"
                            >
                                {formatDate(comment.CREATED_AT)}
                            </Typography>

                            <Divider sx={{ mt: 2 }} />

                        </Box>
                    ))
                )}

            </Paper>
        </Box>
    );
}

export default PostDetail;