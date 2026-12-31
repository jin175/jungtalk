
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
    Box, Paper, Typography, Tabs, Tab,
    CircularProgress, Button, Divider
} from '@mui/material';

import BookmarkRoundedIcon from '@mui/icons-material/BookmarkRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';

function History() {
    const navigate = useNavigate();

    const [tab, setTab] = useState(0);
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    const token = localStorage.getItem('token');

    // 탭에 따라 목록 조회
    const fetchHistory = async () => {
        if (!token) {
            setPosts([]);
            setMessage('로그인이 필요합니다.');
            return;
        }

        setLoading(true);
        setMessage('');

        try {
            const url = tab === 0
                ? 'http://localhost:3000/api/bookmarks'
                : 'http://localhost:3000/api/likes/mine';

            const response = await fetch(url, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || '목록을 불러오지 못했습니다.');
            }

            setPosts(Array.isArray(data) ? data : []);

            if (!data.length) {
                setMessage(
                    tab === 0
                        ? '저장한 게시글이 없습니다.'
                        : '좋아요한 게시글이 없습니다.'
                );
            }
        } catch (error) {
            console.error('History 조회 오류:', error);
            setMessage(error.message || '목록 조회에 실패했습니다.');
            setPosts([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchHistory();
    }, [tab]);

    // 북마크 / 좋아요 취소
    const handleRemove = async (e, postId) => {
        e.stopPropagation();

        const type = tab === 0 ? '북마크' : '좋아요';

        if (!window.confirm(`${type}를 취소할까요?`)) return;

        try {
            const url = tab === 0
                ? `http://localhost:3000/api/bookmarks/${postId}`
                : `http://localhost:3000/api/likes/${postId}`;

            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || `${type} 취소 실패`);
            }

            setPosts(prev => prev.filter(
                post => Number(post.POST_ID) !== Number(postId)
            ));

            if (posts.length <= 1) {
                setMessage(
                    tab === 0
                        ? '저장한 게시글이 없습니다.'
                        : '좋아요한 게시글이 없습니다.'
                );
            }
        } catch (error) {
            alert(error.message);
        }
    };

    const formatDate = (date) => {
        if (!date) return '';

        const parsed = new Date(date);

        if (Number.isNaN(parsed.getTime())) return '';

        return parsed.toLocaleDateString('ko-KR');
    };

    return (
        <Box
            sx={{
                minHeight: 'calc(100vh - 64px)',
                backgroundColor: '#F8F7F6',
                py: 4,
                px: 2
            }}
        >
            <Box sx={{ maxWidth: 900, mx: 'auto' }}>

                {/* 상단 */}
                <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
                    <Button
                        onClick={() => navigate(-1)}
                        sx={{
                            minWidth: 40,
                            color: '#171717',
                            mr: 1
                        }}
                    >
                        <ArrowBackRoundedIcon />
                    </Button>

                    <Box>
                        <Typography
                            sx={{
                                fontSize: 25,
                                fontWeight: 800,
                                color: '#171717'
                            }}
                        >
                            History
                        </Typography>

                        <Typography sx={{ color: '#777', fontSize: 13 }}>
                            내가 저장하고 좋아요한 게시글
                        </Typography>
                    </Box>
                </Box>

                {/* 탭 */}
                <Paper
                    elevation={0}
                    sx={{
                        borderRadius: 0,
                        backgroundColor: 'transparent',
                        borderBottom: '1px solid #E5E2DF'
                    }}
                >
                    <Tabs
                        value={tab}
                        onChange={(e, value) => setTab(value)}
                        variant="fullWidth"
                        sx={{
                            '& .MuiTab-root': {
                                color: '#888',
                                fontWeight: 700,
                                fontSize: 15,
                                py: 2
                            },
                            '& .Mui-selected': {
                                color: '#171717 !important'
                            },
                            '& .MuiTabs-indicator': {
                                backgroundColor: '#171717',
                                height: 3
                            }
                        }}
                    >
                        <Tab
                            icon={<BookmarkRoundedIcon />}
                            iconPosition="start"
                            label="Bookmarks"
                        />

                        <Tab
                            icon={<FavoriteRoundedIcon />}
                            iconPosition="start"
                            label="Likes"
                        />
                    </Tabs>
                </Paper>

                {/* 게시글 목록 */}
                <Box sx={{ mt: 2 }}>
                    {loading ? (
                        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
                            <CircularProgress sx={{ color: '#171717' }} />
                        </Box>
                    ) : posts.length > 0 ? (
                        posts.map(post => (
                            <Paper
                                key={post.POST_ID}
                                elevation={0}
                                onClick={() => navigate(`/posts/${post.POST_ID}`)}
                                sx={{
                                    p: 3,
                                    mb: 1.5,
                                    borderRadius: 2,
                                    backgroundColor: '#FFFFFF',
                                    border: '1px solid #EAE7E4',
                                    cursor: 'pointer',
                                    transition: '0.2s',
                                    '&:hover': {
                                        borderColor: '#999',
                                        transform: 'translateY(-1px)'
                                    }
                                }}
                            >
                                <Box
                                    sx={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center',
                                        mb: 1
                                    }}
                                >
                                    <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                                        <Typography
                                            sx={{
                                                fontSize: 13,
                                                fontWeight: 700,
                                                color: '#171717'
                                            }}
                                        >
                                            {post.NICKNAME || '사용자'}
                                        </Typography>

                                        <Typography sx={{ color: '#999', fontSize: 12 }}>
                                            {formatDate(post.CREATED_AT)}
                                        </Typography>
                                    </Box>

                                    <Typography
                                        sx={{
                                            fontSize: 12,
                                            color: '#777'
                                        }}
                                    >
                                        {post.CATEGORY_NAME}
                                    </Typography>
                                </Box>

                                <Typography
                                    sx={{
                                        fontSize: 18,
                                        fontWeight: 800,
                                        color: '#171717',
                                        mb: 1,
                                        wordBreak: 'break-word'
                                    }}
                                >
                                    {post.TITLE}
                                </Typography>

                                <Typography
                                    sx={{
                                        fontSize: 14,
                                        color: '#666',
                                        whiteSpace: 'pre-line',
                                        overflow: 'hidden',
                                        display: '-webkit-box',
                                        WebkitLineClamp: 3,
                                        WebkitBoxOrient: 'vertical',
                                        lineHeight: 1.7
                                    }}
                                >
                                    {post.CONTENT}
                                </Typography>

                                <Divider sx={{ my: 2, borderColor: '#F0EEEC' }} />

                                <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
                                    <Button
                                        size="small"
                                        onClick={(e) => handleRemove(e, post.POST_ID)}
                                        sx={{
                                            color: '#777',
                                            fontSize: 12,
                                            fontWeight: 700
                                        }}
                                    >
                                        {tab === 0 ? '북마크 취소' : '좋아요 취소'}
                                    </Button>
                                </Box>
                            </Paper>
                        ))
                    ) : (
                        <Box
                            sx={{
                                py: 10,
                                textAlign: 'center',
                                color: '#888'
                            }}
                        >
                            <Typography sx={{ fontSize: 15 }}>
                                {message || '게시글이 없습니다.'}
                            </Typography>
                        </Box>
                    )}
                </Box>
            </Box>
        </Box>
    );
}

export default History;
