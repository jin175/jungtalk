
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
    Box, Paper, Typography, TextField, Button,
    MenuItem, CircularProgress
} from '@mui/material';

function PostEdit() {
    const { postId } = useParams();
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [categoryId, setCategoryId] = useState('');
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');

    useEffect(() => {
        async function loadData() {
            try {
                const [postRes, categoryRes] = await Promise.all([
                    fetch(`http://localhost:3000/api/posts/${postId}`),
                    fetch('http://localhost:3000/api/posts/categories')
                ]);

                if (!postRes.ok || !categoryRes.ok) {
                    throw new Error();
                }

                const post = await postRes.json();
                const categoryList = await categoryRes.json();

                setCategories(categoryList);
                setCategoryId(String(
                    categoryList.find(c => c.CATEGORY_NAME === post.CATEGORY_NAME)?.CATEGORY_ID || ''
                ));
                setTitle(post.TITLE);
                setContent(post.CONTENT);
            } catch {
                setMessage('게시글을 불러오지 못했습니다.');
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, [postId]);

    async function handleSubmit(e) {
        e.preventDefault();
        setMessage('');

        try {
            const token = localStorage.getItem('token');

            const res = await fetch(
                `http://localhost:3000/api/posts/${postId}`,
                {
                    method: 'PUT',
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${token}`
                    },
                    body: JSON.stringify({ categoryId, title, content })
                }
            );

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.message || '수정 실패');
            }

            alert('게시글이 수정되었습니다.');
            navigate(`/posts/${postId}`);
        } catch (err) {
            setMessage(err.message);
        }
    }

    if (loading) {
        return <Box sx={{ p: 5, textAlign: 'center' }}><CircularProgress /></Box>;
    }

    return (
        <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h5" fontWeight="bold" mb={3}>
                    게시글 수정
                </Typography>

                {message && <Typography color="error" mb={2}>{message}</Typography>}

                <Box component="form" onSubmit={handleSubmit}>
                    <TextField
                        select fullWidth label="카테고리"
                        value={categoryId}
                        onChange={e => setCategoryId(e.target.value)}
                        sx={{ mb: 2 }}
                    >
                        {categories.map(c => (
                            <MenuItem key={c.CATEGORY_ID} value={String(c.CATEGORY_ID)}>
                                {c.CATEGORY_NAME}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        fullWidth label="제목"
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        sx={{ mb: 2 }}
                    />

                    <TextField
                        fullWidth multiline minRows={8} label="내용"
                        value={content}
                        onChange={e => setContent(e.target.value)}
                        sx={{ mb: 2 }}
                    />

                    <Button type="submit" variant="contained">
                        수정 완료
                    </Button>
                    <Button onClick={() => navigate(`/posts/${postId}`)} sx={{ ml: 1 }}>
                        취소
                    </Button>
                </Box>
            </Paper>
        </Box>
    );
}

export default PostEdit;
