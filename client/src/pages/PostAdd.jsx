import { useEffect, useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';

import {
    Box, Paper, Typography, TextField, Button,
    MenuItem, Alert, Stack, IconButton, Divider
} from '@mui/material';

import ImageRoundedIcon from '@mui/icons-material/ImageRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';

const API = 'http://localhost:3000/api';

const mainColor = '#171717';
const backgroundColor = '#FAF8F5';
const lightColor = '#F1EAE2';
const borderColor = '#E8DED3';
const pointColor = '#A1846A';

const inputStyle = {
    '& .MuiOutlinedInput-root': {
        borderRadius: 2.5,
        backgroundColor: '#FAF8F5',
        '& fieldset': {
            borderColor: borderColor
        },
        '&:hover fieldset': {
            borderColor: pointColor
        },
        '&.Mui-focused fieldset': {
            borderColor: pointColor
        }
    },
    '& label.Mui-focused': {
        color: pointColor
    }
};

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
            images.forEach(image => {
                URL.revokeObjectURL(image.preview);
            });
        };
    }, [images]);

    const handleImageChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setMessage('이미지 파일만 선택해 주세요.');
            e.target.value = '';
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setMessage('이미지는 10MB 이하로 선택해 주세요.');
            e.target.value = '';
            return;
        }

        setImages([{
            file,
            preview: URL.createObjectURL(file)
        }]);

        setMessage('');
        e.target.value = '';
    };

    const removeImage = () => {
        setImages([]);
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
            let imageUrl = null;

            if (images.length > 0) {
                imageUrl = await uploadImage(images[0].file, token);
            }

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
            setMessage(
                error.message || '게시글 작성 중 오류가 발생했습니다.'
            );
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
                backgroundColor
            }}
        >
            <Paper
                sx={{
                    p: { xs: 2.5, md: 4 },
                    borderRadius: 3,
                    border: `1px solid ${borderColor}`,
                    boxShadow: 'none'
                }}
            >
                {/* 상단 제목 */}
                <Stack direction="row" alignItems="center" spacing={1.5}>
                    <Box
                        sx={{
                            width: 44,
                            height: 44,
                            borderRadius: 2.5,
                            backgroundColor: lightColor,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: pointColor
                        }}
                    >
                        <EditRoundedIcon />
                    </Box>

                    <Box>
                        <Typography
                            variant="h5"
                            fontWeight={800}
                            color={mainColor}
                        >
                            새 게시글 작성
                        </Typography>

                        <Typography variant="body2" color="text.secondary">
                            좋아하는 이야기를 자유롭게 공유해 보세요.
                        </Typography>
                    </Box>
                </Stack>

                <Divider sx={{ my: 3, borderColor }} />

                <Box component="form" onSubmit={handleSubmit}>
                    <Stack spacing={2}>
                        {/* 카테고리 */}
                        <TextField
                            select
                            fullWidth
                            label="카테고리"
                            value={categoryId}
                            onChange={e => setCategoryId(e.target.value)}
                            required
                            sx={inputStyle}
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

                        {/* 제목 */}
                        <TextField
                            fullWidth
                            label="제목"
                            placeholder="게시글 제목을 입력해 주세요."
                            value={title}
                            onChange={e => setTitle(e.target.value)}
                            required
                            sx={inputStyle}
                        />

                        {/* 내용 */}
                        <TextField
                            fullWidth
                            label="내용"
                            placeholder="어떤 이야기를 나누고 싶으신가요?"
                            multiline
                            rows={7}
                            value={content}
                            onChange={e => setContent(e.target.value)}
                            required
                            sx={inputStyle}
                        />

                        {/* 사진 첨부 */}
                        <Box>
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                hidden
                                onChange={handleImageChange}
                            />

                            <Stack
                                direction="row"
                                alignItems="center"
                                spacing={1.5}
                            >
                                <Button
                                    variant="outlined"
                                    startIcon={<ImageRoundedIcon />}
                                    onClick={() => fileInputRef.current?.click()}
                                    sx={{
                                        borderColor,
                                        color: pointColor,
                                        borderRadius: 2,
                                        px: 2,
                                        py: 1,
                                        fontWeight: 'bold',
                                        '&:hover': {
                                            borderColor: pointColor,
                                            backgroundColor: lightColor
                                        }
                                    }}
                                >
                                    사진 첨부
                                </Button>

                                <Typography
                                    variant="caption"
                                    color="text.secondary"
                                >
                                    이미지 1장 · 최대 10MB
                                </Typography>
                            </Stack>

                            {/* 이미지 미리보기 */}
                            {images.length > 0 && (
                                <Box
                                    sx={{
                                        width: 140,
                                        height: 140,
                                        position: 'relative',
                                        mt: 2
                                    }}
                                >
                                    <Box
                                        component="img"
                                        src={images[0].preview}
                                        alt="첨부 이미지"
                                        sx={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover',
                                            borderRadius: 2,
                                            border: `1px solid ${borderColor}`
                                        }}
                                    />

                                    <IconButton
                                        size="small"
                                        onClick={removeImage}
                                        sx={{
                                            position: 'absolute',
                                            top: 5,
                                            right: 5,
                                            backgroundColor: mainColor,
                                            color: '#fff',
                                            '&:hover': {
                                                backgroundColor: '#444'
                                            }
                                        }}
                                    >
                                        <CloseRoundedIcon fontSize="small" />
                                    </IconButton>
                                </Box>
                            )}
                        </Box>

                        {/* 오류 메시지 */}
                        {message && (
                            <Alert severity="error">
                                {message}
                            </Alert>
                        )}

                        <Divider sx={{ borderColor }} />

                        {/* 하단 버튼 */}
                        <Stack
                            direction="row"
                            justifyContent="flex-end"
                            spacing={1}
                        >
                            <Button
                                component={Link}
                                to="/posts"
                                variant="outlined"
                                disabled={submitting}
                                sx={{
                                    minWidth: 90,
                                    borderColor,
                                    color: mainColor,
                                    borderRadius: 2,
                                    py: 1.2,
                                    '&:hover': {
                                        backgroundColor: lightColor,
                                        borderColor: pointColor
                                    }
                                }}
                            >
                                취소
                            </Button>

                            <Button
                                type="submit"
                                variant="contained"
                                disabled={submitting}
                                sx={{
                                    minWidth: 130,
                                    backgroundColor: mainColor,
                                    color: '#fff',
                                    borderRadius: 2,
                                    py: 1.2,
                                    fontWeight: 'bold',
                                    boxShadow: 'none',
                                    '&:hover': {
                                        backgroundColor: '#333',
                                        boxShadow: 'none'
                                    }
                                }}
                            >
                                {submitting ? '등록 중...' : '게시글 등록'}
                            </Button>
                        </Stack>
                    </Stack>
                </Box>
            </Paper>
        </Box>
    );
}

export default PostAdd;