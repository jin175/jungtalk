
import { useEffect, useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';

import {
    Box, Paper, Typography, TextField, Button,
    MenuItem, Alert, Stack, IconButton
} from '@mui/material';

import ImageRoundedIcon from '@mui/icons-material/ImageRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';

const API = 'http://localhost:3000/api';

function PostAdd() {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const [categories, setCategories] = useState([]);
    const [categoryId, setCategoryId] = useState('');
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [images, setImages] = useState([]);
    const [message, setMessage] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let cancelled = false;

        async function fetchCategories() {
            try {
                const res = await fetch(`${API}/posts/categories`);
                if (!res.ok) throw new Error();

                const data = await res.json();

                if (!cancelled) {
                    setCategories(Array.isArray(data) ? data : []);
                }
            } catch {
                if (!cancelled) {
                    setMessage('카테고리를 불러오지 못했습니다.');
                }
            }
        }

        fetchCategories();

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        return () => {
            images.forEach(image => URL.revokeObjectURL(image.preview));
        };
    }, [images]);

    const handleImageChange = (e) => {
        const files = Array.from(e.target.files || []);

        const validFiles = files.filter(file => {
            if (!file.type.startsWith('image/')) return false;

            if (file.size > 10 * 1024 * 1024) {
                setMessage('이미지는 한 장당 10MB 이하로 선택해 주세요.');
                return false;
            }

            return true;
        });

        setImages(prev => [
            ...prev,
            ...validFiles.map(file => ({
                file,
                preview: URL.createObjectURL(file)
            }))
        ]);

        e.target.value = '';
    };

    const removeImage = (index) => {
        setImages(prev => prev.filter((_, i) => i !== index));
    };

    const uploadImage = async (file, token) => {
        const formData = new FormData();
        formData.append('image', file);
        formData.append('type', 'post');

        const response = await fetch(`${API}/upload`, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${token}`
            },
            body: formData
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.message || '이미지 업로드 실패');
        }

        return data.imageUrl;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');

        const token = localStorage.getItem('token');

        if (!token) {
            alert('로그인이 필요합니다.');
            navigate('/login');
            return;
        }

        if (!categoryId || !title.trim() || !content.trim()) {
            setMessage('모든 항목을 입력해 주세요.');
            return;
        }

        setSubmitting(true);

        try {
            // 이미지 Cloudinary 업로드
            const imageUrls = [];

            for (const image of images) {
                const url = await uploadImage(image.file, token);
                imageUrls.push(url);
            }

            // 현재 DB IMAGE_URL 컬럼은 단일 URL 저장
            const imageUrl = imageUrls[0] || null;

            // 게시글 등록
            const response = await fetch(`${API}/posts`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    categoryId,
                    title: title.trim(),
                    content: content.trim(),
                    imageUrl
                })
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(data.message || '게시글 등록에 실패했습니다.');
            }

            alert('게시글 작성 성공!');
            navigate('/posts');

        } catch (error) {
            setMessage(error.message || '게시글 작성 중 오류가 발생했습니다.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Box
            sx={{
                maxWidth: 800,
                mx: 'auto',
                p: { xs: 2, md: 3 },
                minHeight: '100vh',
                backgroundColor: '#FAF8F5'
            }}
        >
            <Paper
                sx={{
                    p: { xs: 2.5, md: 4 },
                    borderRadius: 3,
                    border: '1px solid #E8DED3',
                    boxShadow: 'none'
                }}
            >
                <Typography variant="h4" fontWeight="bold" mb={3} color="#171717">
                    게시글 작성
                </Typography>

                <Box component="form" onSubmit={handleSubmit}>
                    <TextField
                        select
                        fullWidth
                        label="카테고리"
                        value={categoryId}
                        onChange={e => setCategoryId(e.target.value)}
                        margin="normal"
                        required
                    >
                        {categories.map(item => (
                            <MenuItem
                                key={item.CATEGORY_ID}
                                value={item.CATEGORY_ID}
                            >
                                {item.CATEGORY_NAME}
                            </MenuItem>
                        ))}
                    </TextField>

                    <TextField
                        fullWidth
                        label="제목"
                        margin="normal"
                        value={title}
                        onChange={e => setTitle(e.target.value)}
                        required
                    />

                    <TextField
                        fullWidth
                        label="내용"
                        margin="normal"
                        multiline
                        rows={10}
                        value={content}
                        onChange={e => setContent(e.target.value)}
                        required
                    />

                    <Box mt={3}>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            hidden
                            onChange={handleImageChange}
                        />

                        <Button
                            variant="outlined"
                            startIcon={<ImageRoundedIcon />}
                            onClick={() => fileInputRef.current?.click()}
                            sx={{
                                borderColor: '#A1846A',
                                color: '#171717',
                                borderRadius: 3
                            }}
                        >
                            사진 첨부
                        </Button>

                        <Typography
                            variant="caption"
                            display="block"
                            color="text.secondary"
                            mt={1}
                        >
                            이미지 최대 10MB · 여러 장 선택 가능
                        </Typography>

                        {images.length > 0 && (
                            <Stack
                                direction="row"
                                flexWrap="wrap"
                                gap={1.5}
                                mt={2}
                            >
                                {images.map((image, index) => (
                                    <Box
                                        key={`${image.file.name}-${index}`}
                                        sx={{
                                            width: 130,
                                            height: 130,
                                            position: 'relative'
                                        }}
                                    >
                                        <Box
                                            component="img"
                                            src={image.preview}
                                            alt="첨부 이미지"
                                            sx={{
                                                width: '100%',
                                                height: '100%',
                                                objectFit: 'cover',
                                                borderRadius: 2
                                            }}
                                        />

                                        <IconButton
                                            size="small"
                                            onClick={() => removeImage(index)}
                                            sx={{
                                                position: 'absolute',
                                                top: 4,
                                                right: 4,
                                                backgroundColor: '#171717',
                                                '& .MuiSvgIcon-root': {
                                                    color: '#fff'
                                                }
                                            }}
                                        >
                                            <CloseRoundedIcon fontSize="small" />
                                        </IconButton>
                                    </Box>
                                ))}
                            </Stack>
                        )}
                    </Box>

                    {message && (
                        <Alert severity="error" sx={{ mt: 2 }}>
                            {message}
                        </Alert>
                    )}

                    <Box display="flex" gap={1} mt={3}>
                        <Button
                            type="submit"
                            variant="contained"
                            fullWidth
                            disabled={submitting}
                            sx={{
                                backgroundColor: '#171717',
                                borderRadius: 3,
                                py: 1.3,
                                '&:hover': { backgroundColor: '#333' }
                            }}
                        >
                            {submitting ? '이미지 업로드 및 등록 중...' : '등록'}
                        </Button>

                        <Button
                            component={Link}
                            to="/posts"
                            variant="outlined"
                            fullWidth
                            disabled={submitting}
                            sx={{
                                borderColor: '#A1846A',
                                color: '#171717',
                                borderRadius: 3
                            }}
                        >
                            취소
                        </Button>
                    </Box>
                </Box>
            </Paper>
        </Box>
    );
}

export default PostAdd;
