import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
    Box, Paper, Typography, TextField, Button,
    MenuItem, Alert
} from '@mui/material';

function PostAdd() {
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [categoryId, setCategoryId] = useState('');
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let cancelled = false;

        async function fetchCategories() {
            try {
                const res = await fetch('http://localhost:3000/api/posts/categories');
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }
                const data = await res.json();
                if (!cancelled) {
                    setCategories(Array.isArray(data) ? data : []);
                }
            } catch {
                if (!cancelled) {
                    setCategories([]);
                    setMessage('카테고리를 불러오지 못했습니다.');
                }
            }
        }

        fetchCategories();
        return () => {
            cancelled = true;
        };
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');

        const token = localStorage.getItem('token');

        if (!token) {
            alert('로그인이 필요합니다.');
            navigate('/login');
            return;
        }

        setSubmitting(true);
        try {
            const response = await fetch('http://localhost:3000/api/posts', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ categoryId, title, content })
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                setMessage(data.message || '게시글 등록에 실패했습니다.');
                return;
            }

            alert('게시글 작성 성공!');
            navigate('/posts');
        } catch {
            setMessage('서버에 연결할 수 없습니다.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Box sx={{ maxWidth: 700, mx: 'auto', p: 3 }}>
            <Paper sx={{ p: 4 }}>
                <Typography variant="h4" fontWeight="bold" mb={3}>
                    게시글 작성
                </Typography>

                <Box component="form" onSubmit={handleSubmit}>
                    <TextField
                        select fullWidth label="카테고리"
                        value={categoryId}
                        onChange={e => setCategoryId(e.target.value)}
                        margin="normal" required
                    >
                        {categories.map(item => (
                            <MenuItem key={item.CATEGORY_ID} value={item.CATEGORY_ID}>
                                {item.CATEGORY_NAME}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        fullWidth label="제목" margin="normal"
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        required
                    />

                    <TextField
                        fullWidth label="내용" margin="normal"
                        multiline rows={10}
                        value={content}
                        onChange={e => setContent(e.target.value)}
                        required
                    />

                    {message && <Alert severity="error" sx={{ mt: 2 }}>{message}</Alert>}

                    <Box display="flex" gap={1} mt={3}>
                        <Button
                            type="submit"
                            variant="contained"
                            fullWidth
                            disabled={submitting}
                        >
                            {submitting ? '등록 중...' : '등록'}
                        </Button>
                        <Button component={Link} to="/posts" variant="outlined" fullWidth>
                            취소
                        </Button>
                    </Box>
                </Box>
            </Paper>
        </Box>
    );
}

export default PostAdd;