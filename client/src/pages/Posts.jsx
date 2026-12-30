import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    Box,
    Button,
    Paper,
    Typography,
    List,
    ListItemButton,
    Divider,
    Chip,
    CircularProgress,
} from '@mui/material';

function formatDate(value) {
    if (!value) return '';
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString();
}

function Posts() {
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');

    useEffect(() => {
        let cancelled = false;

        async function fetchPosts() {
            try {
                setLoading(true);
                setMessage('');

                const res = await fetch('http://localhost:3000/api/posts');
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }

                const data = await res.json();
                if (!cancelled) {
                    setPosts(Array.isArray(data) ? data : []);
                }
            } catch {
                if (!cancelled) {
                    setPosts([]);
                    setMessage('게시글을 불러오지 못했습니다.');
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        fetchPosts();
        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
            <Typography variant="h4" fontWeight="bold" mb={1}>
                중드톡
            </Typography>
            <Typography color="text.secondary" mb={3}>
                중국 드라마와 영화 이야기
            </Typography>

            <Box
                sx={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    mb: 2,
                }}
            >
                <Typography variant="h5" fontWeight="bold">
                    게시글
                </Typography>
                <Button component={Link} to="/posts/add" variant="contained">
                    글쓰기
                </Button>
            </Box>

            {message && (
                <Typography color="error" sx={{ mb: 2 }}>
                    {message}
                </Typography>
            )}

            {loading ? (
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                    <CircularProgress size={28} />
                </Paper>
            ) : posts.length === 0 ? (
                <Paper sx={{ p: 4, textAlign: 'center' }}>
                    아직 게시글이 없습니다.
                </Paper>
            ) : (
                <Paper>
                    <List disablePadding>
                        {posts.map((post, index) => (
                            <Box key={post.POST_ID}>
                                <ListItemButton
                                    component={Link}
                                    to={`/posts/${post.POST_ID}`}
                                    sx={{ display: 'block', py: 2 }}
                                >
                                    <Chip
                                        label={post.CATEGORY_NAME || '일반'}
                                        size="small"
                                        sx={{ mb: 1 }}
                                    />
                                    <Typography fontWeight="bold">
                                        {post.TITLE}
                                    </Typography>
                                    <Typography color="text.secondary" variant="body2">
                                        {post.NICKNAME}
                                        {formatDate(post.CREATED_AT)
                                            ? ` · ${formatDate(post.CREATED_AT)}`
                                            : ''}
                                    </Typography>
                                </ListItemButton>
                                {index < posts.length - 1 && <Divider />}
                            </Box>
                        ))}
                    </List>
                </Paper>
            )}
        </Box>
    );
}

export default Posts;