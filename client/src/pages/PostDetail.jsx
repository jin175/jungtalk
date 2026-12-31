import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';

import {
    Box, Paper, Typography, Button, Chip, CircularProgress,
    TextField, Divider, Avatar, Stack, IconButton
} from '@mui/material';

import FavoriteIcon from '@mui/icons-material/Favorite';
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder';
import RepeatRoundedIcon from '@mui/icons-material/RepeatRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';

const API = 'http://localhost:3000/api';

const cardStyle = {
    bgcolor: '#fffdfa',
    border: '1px solid #e8e2da',
    borderRadius: '20px',
    boxShadow: 'none'
};

const mainButton = {
    bgcolor: '#171717',
    color: '#fff',
    borderRadius: '12px',
    px: 2.5,
    py: 1,
    boxShadow: 'none',
    '&:hover': {
        bgcolor: '#333',
        boxShadow: 'none'
    }
};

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

    async function fetchPost() {
        const res = await fetch(`${API}/posts/${postId}`);

        if (!res.ok) throw new Error('게시글 조회 실패');

        setPost(await res.json());
    }

    async function fetchComments() {
        const res = await fetch(`${API}/comments/${postId}`);

        if (!res.ok) throw new Error('댓글 조회 실패');

        setComments(await res.json());
    }

    async function fetchLikes() {
        const res = await fetch(`${API}/likes/${postId}`, {
            headers: token
                ? { Authorization: `Bearer ${token}` }
                : {}
        });

        if (!res.ok) throw new Error('좋아요 조회 실패');

        const data = await res.json();

        setLikeCount(data.count);
        setLiked(data.liked);
    }

    async function handleLike() {
        if (!token) {
            alert('로그인이 필요합니다.');
            return;
        }

        try {
            const res = await fetch(`${API}/likes/${postId}`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            setLiked(data.liked);
            setLikeCount(data.count);

        } catch (err) {
            alert(err.message || '좋아요 처리 실패');
        }
    }

    async function fetchReposts() {
        const res = await fetch(`${API}/reposts/${postId}`, {
            headers: token
                ? { Authorization: `Bearer ${token}` }
                : {}
        });

        if (!res.ok) throw new Error('리포스트 조회 실패');

        const data = await res.json();

        setRepostCount(data.repostCount);
        setIsReposted(data.isReposted);
    }

    async function handleRepost() {
        if (!token) {
            alert('로그인이 필요합니다.');
            return;
        }

        try {
            const res = await fetch(`${API}/reposts/${postId}`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            setIsReposted(data.isReposted);
            setRepostCount(data.repostCount);

        } catch (err) {
            alert(err.message || '리포스트 처리 실패');
        }
    }

    useEffect(() => {
        async function loadData() {
            setLoading(true);
            setMessage('');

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

    async function handleDelete() {
        if (!window.confirm('정말 삭제하시겠습니까?')) return;

        try {
            const res = await fetch(`${API}/posts/${postId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            alert('게시글이 삭제되었습니다.');
            navigate('/posts');

        } catch (err) {
            alert(err.message);
        }
    }

    async function handleCommentAdd(e) {
        e.preventDefault();

        if (!token) {
            alert('로그인이 필요합니다.');
            return;
        }

        if (!commentContent.trim()) {
            alert('댓글 내용을 입력해 주세요.');
            return;
        }

        try {
            const res = await fetch(`${API}/comments/${postId}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    content: commentContent
                })
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            setCommentContent('');
            await fetchComments();

        } catch (err) {
            alert(err.message);
        }
    }

    async function handleCommentDelete(commentId) {
        if (!window.confirm('댓글을 삭제하시겠습니까?')) return;

        try {
            const res = await fetch(`${API}/comments/${commentId}`, {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await res.json();

            if (!res.ok) throw new Error(data.message);

            await fetchComments();

        } catch (err) {
            alert(err.message);
        }
    }

    function formatDate(value) {
        if (!value) return '';

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return '';

        return date.toLocaleString('ko-KR');
    }

    if (loading) {
        return (
            <Box sx={{ p: 5, textAlign: 'center' }}>
                <CircularProgress sx={{ color: '#171717' }} />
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
        <Box sx={{ maxWidth: 800, mx: 'auto', py: 2 }}>

            {/* 목록으로 돌아가기 */}
            <Button
                component={Link}
                to="/posts"
                startIcon={<ArrowBackRoundedIcon />}
                sx={{
                    color: '#625b53',
                    fontWeight: 700,
                    mb: 1
                }}
            >
                목록으로
            </Button>

            {/* 게시글 영역 */}
            {post && (
                <Paper sx={{ ...cardStyle, p: 3 }}>

                    {/* 작성자 */}
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1.5}
                        mb={2}
                    >
                        <Avatar
                            src={post.PROFILE_IMAGE || post.PROFILE_IMG || ''}
                            sx={{
                                width: 48,
                                height: 48,
                                bgcolor: '#242424',
                                fontWeight: 700
                            }}
                        >
                            {(post.NICKNAME || '?').charAt(0)}
                        </Avatar>

                        <Box>
                            <Typography
                                component={Link}
                                to={`/users/${post.USER_ID}`}
                                sx={{
                                    color: '#222',
                                    fontWeight: 800,
                                    textDecoration: 'none',
                                    '&:hover': {
                                        textDecoration: 'underline'
                                    }
                                }}
                            >
                                {post.NICKNAME}
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                {formatDate(post.CREATED_AT)}
                            </Typography>
                        </Box>
                    </Stack>

                    {/* 카테고리 */}
                    <Chip
                        label={post.CATEGORY_NAME || '게시글'}
                        size="small"
                        sx={{
                            bgcolor: '#f2ebe2',
                            color: '#8b735b',
                            fontWeight: 700,
                            mb: 1.5
                        }}
                    />

                    {/* 제목 */}
                    <Typography
                        variant="h5"
                        sx={{
                            fontWeight: 800,
                            color: '#222',
                            mb: 2,
                            textAlign: 'left',
                            wordBreak: 'break-word'
                        }}
                    >
                        {post.TITLE}
                    </Typography>

                    {/* 본문 */}
                    <Typography
                        sx={{
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            lineHeight: 1.8,
                            color: '#38332e',
                            mb: 2,
                            textAlign: 'left'
                        }}
                    >
                        {post.CONTENT}
                    </Typography>

                    {/* 게시글 이미지 */}
                    {(post.IMAGE_URL || post.imageUrl) && (
                        <Box
                            component="img"
                            src={post.IMAGE_URL || post.imageUrl}
                            alt="게시글 이미지"
                            sx={{
                                display: 'block',
                                width: '100%',
                                maxHeight: 650,
                                objectFit: 'contain',
                                borderRadius: '16px',
                                bgcolor: '#f5f1eb',
                                mb: 2
                            }}
                        />
                    )}

                    <Divider sx={{ borderColor: '#eee8e0' }} />

                    {/* 좋아요 / 댓글 / 리포스트 */}
                    <Stack
                        direction="row"
                        alignItems="center"
                        spacing={1}
                        sx={{ py: 1 }}
                    >
                        <Button
                            onClick={handleLike}
                            startIcon={
                                liked
                                    ? <FavoriteIcon />
                                    : <FavoriteBorderIcon />
                            }
                            sx={{
                                color: liked ? '#e45168' : '#9b8873',
                                fontWeight: liked ? 800 : 500,
                                borderRadius: '10px',
                                '&:hover': {
                                    bgcolor: '#fff0f2'
                                }
                            }}
                        >
                            {likeCount}
                        </Button>

                        <Button
                            onClick={() =>
                                document.getElementById('comments-section')
                                    ?.scrollIntoView({
                                        behavior: 'smooth'
                                    })
                            }
                            startIcon={<ChatBubbleOutlineRoundedIcon />}
                            sx={{
                                color: '#9b8873',
                                borderRadius: '10px',
                                '&:hover': {
                                    bgcolor: '#f4eee7'
                                }
                            }}
                        >
                            {comments.length}
                        </Button>

                        <Button
                            onClick={handleRepost}
                            startIcon={<RepeatRoundedIcon />}
                            sx={{
                                color: isReposted ? '#55956b' : '#9b8873',
                                fontWeight: isReposted ? 800 : 500,
                                borderRadius: '10px',
                                '&:hover': {
                                    bgcolor: '#edf7ef'
                                }
                            }}
                        >
                            {repostCount}
                        </Button>
                    </Stack>

                    {/* 본인 게시글 수정 / 삭제 */}
                    {token && user &&
                        String(user.userId) === String(post.USER_ID) && (
                            <>
                                <Divider sx={{ borderColor: '#eee8e0' }} />

                                <Stack
                                    direction="row"
                                    spacing={1}
                                    justifyContent="flex-end"
                                    mt={2}
                                >
                                    <Button
                                        variant="outlined"
                                        onClick={() =>
                                            navigate(`/posts/${postId}/edit`)
                                        }
                                        sx={{
                                            color: '#333',
                                            borderColor: '#d9d2c9',
                                            borderRadius: '10px',
                                            '&:hover': {
                                                borderColor: '#333',
                                                bgcolor: '#f4eee7'
                                            }
                                        }}
                                    >
                                        수정
                                    </Button>

                                    <Button
                                        variant="outlined"
                                        onClick={handleDelete}
                                        sx={{
                                            color: '#c85d5d',
                                            borderColor: '#e8bcbc',
                                            borderRadius: '10px',
                                            '&:hover': {
                                                borderColor: '#c85d5d',
                                                bgcolor: '#fff0f0'
                                            }
                                        }}
                                    >
                                        삭제
                                    </Button>
                                </Stack>
                            </>
                        )}

                </Paper>
            )}

            {/* 댓글 영역 */}
            <Paper
                id="comments-section"
                sx={{
                    ...cardStyle,
                    p: 3,
                    mt: 2
                }}
            >
                <Stack
                    direction="row"
                    alignItems="center"
                    spacing={1}
                    mb={2}
                >
                    <ChatBubbleOutlineRoundedIcon
                        sx={{ color: '#9b8873' }}
                    />

                    <Typography
                        variant="h6"
                        sx={{ fontWeight: 800 }}
                    >
                        댓글 {comments.length}개
                    </Typography>
                </Stack>

                {token ? (
                    <Box
                        component="form"
                        onSubmit={handleCommentAdd}
                        sx={{ mb: 2 }}
                    >
                        <TextField
                            fullWidth
                            multiline
                            minRows={2}
                            placeholder="따뜻한 댓글을 남겨주세요."
                            value={commentContent}
                            onChange={e =>
                                setCommentContent(e.target.value)
                            }
                            inputProps={{ maxLength: 2000 }}
                            sx={{
                                '& .MuiOutlinedInput-root': {
                                    bgcolor: '#faf7f2',
                                    borderRadius: '14px',
                                    '& fieldset': {
                                        borderColor: '#e8e2da'
                                    },
                                    '&.Mui-focused fieldset': {
                                        borderColor: '#9b8873'
                                    }
                                }
                            }}
                        />

                        <Box
                            sx={{
                                display: 'flex',
                                justifyContent: 'flex-end',
                                alignItems: 'center',
                                gap: 1.5,
                                mt: 1.5
                            }}
                        >
                            <Typography
                                variant="caption"
                                sx={{ color: '#9b8873' }}
                            >
                                {commentContent.length} / 2000
                            </Typography>

                            <Button
                                type="submit"
                                variant="contained"
                                sx={{
                                    ...mainButton,
                                    minWidth: 100,
                                    height: 40
                                }}
                            >
                                댓글 작성
                            </Button>
                        </Box>



                    </Box>
                ) : (
                    <Typography
                        color="text.secondary"
                        sx={{ mb: 2 }}
                    >
                        댓글을 작성하려면 로그인해 주세요.
                    </Typography>
                )}

                <Divider sx={{ borderColor: '#eee8e0' }} />

                {comments.length === 0 ? (
                    <Box sx={{ textAlign: 'center', py: 4 }}>
                        <ChatBubbleOutlineRoundedIcon
                            sx={{
                                color: '#c5b7a7',
                                fontSize: 32,
                                mb: 1
                            }}
                        />

                        <Typography color="text.secondary">
                            아직 댓글이 없습니다.
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                        >
                            첫 번째 댓글을 남겨보세요.
                        </Typography>
                    </Box>
                ) : (
                    comments.map(comment => (
                        <Box key={comment.COMMENT_ID}>
                            <Stack
                                direction="row"
                                spacing={1.5}
                                sx={{ py: 2 }}
                            >
                                <Avatar
                                    src={
                                        comment.PROFILE_IMAGE ||
                                        comment.PROFILE_IMG ||
                                        ''
                                    }
                                    sx={{
                                        width: 36,
                                        height: 36,
                                        bgcolor: '#b6a38e',
                                        fontSize: 14
                                    }}
                                >
                                    {(comment.NICKNAME || '?').charAt(0)}
                                </Avatar>

                                <Box sx={{ flex: 1 }}>
                                    <Stack
                                        direction="row"
                                        alignItems="center"
                                        justifyContent="space-between"
                                    >
                                        <Box>
                                            <Typography
                                                fontWeight={800}
                                                fontSize={14}
                                            >
                                                {comment.NICKNAME}
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                {formatDate(comment.CREATED_AT)}
                                            </Typography>
                                        </Box>

                                        {token && user &&
                                            String(user.userId) ===
                                            String(comment.USER_ID) && (
                                                <Button
                                                    size="small"
                                                    onClick={() =>
                                                        handleCommentDelete(
                                                            comment.COMMENT_ID
                                                        )
                                                    }
                                                    sx={{
                                                        color: '#c85d5d'
                                                    }}
                                                >
                                                    삭제
                                                </Button>
                                            )}
                                    </Stack>

                                    <Typography
                                        sx={{
                                            whiteSpace: 'pre-wrap',
                                            wordBreak: 'break-word',
                                            mt: 1,
                                            lineHeight: 1.7
                                        }}
                                    >
                                        {comment.CONTENT}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Divider sx={{ borderColor: '#eee8e0' }} />
                        </Box>
                    ))
                )}
            </Paper>
        </Box>
    );
}

export default PostDetail;