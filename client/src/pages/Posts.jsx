import { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';

import {
    Box, Button, Typography, ListItemButton,
    Divider, Chip, CircularProgress, TextField,
    Avatar, Stack, IconButton, Paper
} from '@mui/material';

import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import MovieRoundedIcon from '@mui/icons-material/MovieRounded';
import ForumRoundedIcon from '@mui/icons-material/ForumRounded';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';
import LocalMoviesRoundedIcon from '@mui/icons-material/LocalMoviesRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import ImageRoundedIcon from '@mui/icons-material/ImageRounded';
import VideocamRoundedIcon from '@mui/icons-material/VideocamRounded';
import GifBoxRoundedIcon from '@mui/icons-material/GifBoxRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import FavoriteBorderRoundedIcon from '@mui/icons-material/FavoriteBorderRounded';
import FavoriteRoundedIcon from '@mui/icons-material/FavoriteRounded';
import ChatBubbleOutlineRoundedIcon from '@mui/icons-material/ChatBubbleOutlineRounded';
import RepeatRoundedIcon from '@mui/icons-material/RepeatRounded';
import BookmarkBorderRoundedIcon from '@mui/icons-material/BookmarkBorderRounded';
import BookmarkRoundedIcon from '@mui/icons-material/BookmarkRounded';

const API = 'http://localhost:3000/api';

function formatDate(value) {
    if (!value) return '';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? ''
        : date.toLocaleDateString('ko-KR');
}

// 추천 순위 카드
function RecommendationRanking({
    title,
    icon,
    items,
    loading,
    emptyMessage,
    mainColor,
    whiteColor,
    lightColor,
    borderColor,
    textColor,
    pointColor
}) {
    return (
        <Paper
            sx={{
                p: 2.2,
                borderRadius: 2,
                backgroundColor: whiteColor,
                border: `1px solid ${borderColor}`,
                boxShadow: 'none'
            }}
        >
            <Typography
                sx={{
                    fontWeight: 'bold',
                    fontSize: 16,
                    color: mainColor,
                    mb: 1.5
                }}
            >
                {icon}
                {title}
            </Typography>

            {loading ? (
                <Box sx={{ textAlign: 'center', py: 2 }}>
                    <CircularProgress size={23} sx={{ color: pointColor }} />
                </Box>
            ) : items.length === 0 ? (
                <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ lineHeight: 1.8, py: 1 }}
                >
                    {emptyMessage}
                </Typography>
            ) : (
                <Stack divider={<Divider sx={{ borderColor }} />}>
                    {items.slice(0, 5).map((item, index) => (
                        <Stack
                            key={item.CONTENT_ID}
                            direction="row"
                            alignItems="center"
                            spacing={1.2}
                            sx={{ py: 1.1, minWidth: 0 }}
                        >
                            <Typography
                                sx={{
                                    width: 20,
                                    flexShrink: 0,
                                    fontWeight: 'bold',
                                    color: index < 3 ? pointColor : '#999999',
                                    textAlign: 'center'
                                }}
                            >
                                {index + 1}
                            </Typography>

                            {item.POSTER_URL ? (
                                <Box
                                    component="img"
                                    src={item.POSTER_URL}
                                    alt={item.TITLE}
                                    sx={{
                                        width: 38,
                                        height: 50,
                                        objectFit: 'cover',
                                        borderRadius: 1,
                                        flexShrink: 0,
                                        backgroundColor: lightColor
                                    }}
                                    onError={e => {
                                        e.currentTarget.style.display = 'none';
                                    }}
                                />
                            ) : (
                                <Box
                                    sx={{
                                        width: 38,
                                        height: 50,
                                        borderRadius: 1,
                                        backgroundColor: lightColor,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0
                                    }}
                                >
                                    {icon}
                                </Box>
                            )}

                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <Typography
                                    variant="body2"
                                    fontWeight="bold"
                                    color={textColor}
                                    sx={{
                                        overflowWrap: 'anywhere',
                                        lineHeight: 1.5
                                    }}
                                >
                                    {item.TITLE}
                                </Typography>

                                <Typography
                                    variant="caption"
                                    sx={{
                                        color: pointColor,
                                        fontWeight: 600
                                    }}
                                >
                                    추천 {Number(item.RECOMMEND_COUNT) || 0}명
                                </Typography>
                            </Box>
                        </Stack>
                    ))}
                </Stack>
            )}
        </Paper>
    );
}

function Posts() {
    const [searchParams] = useSearchParams();

    const [posts, setPosts] = useState([]);
    const [postActions, setPostActions] = useState({});
    const [loading, setLoading] = useState(true);
    const [message, setMessage] = useState('');
    const [keyword, setKeyword] = useState('');
    const [category, setCategory] = useState('전체');

    const [writeContent, setWriteContent] = useState('');
    const [attachments, setAttachments] = useState([]);
    const [submitting, setSubmitting] = useState(false);

    const navigate = useNavigate();

    const [dramas, setDramas] = useState([]);
    const [movies, setMovies] = useState([]);
    const [actors, setActors] = useState([]);
    const [loadingRecommendations, setLoadingRecommendations] = useState(true);

    const imageInputRef = useRef(null);
    const videoInputRef = useRef(null);
    const gifInputRef = useRef(null);

    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    // 따뜻한 블랙 & 아이보리 테마
    const mainColor = '#171717';
    const backgroundColor = '#FAF8F5';
    const whiteColor = '#FFFFFF';
    const lightColor = '#F1EAE2';
    const borderColor = '#E8DED3';
    const textColor = '#24211E';
    const pointColor = '#A1846A';
    const iconColor = '#A1846A';

    const menuCategory = searchParams.get('category') || '';

    // 게시글 조회
    useEffect(() => {
        let cancelled = false;

        async function fetchPosts() {
            try {
                setLoading(true);
                setMessage('');

                const res = await fetch(`${API}/posts`);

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

    // 좋아요, 재게시, 북마크 처리
    const handleFeedAction = async (type, postId) => {
        if (!token) {
            alert('로그인이 필요합니다.');
            return;
        }

        try {
            const res = await fetch(`${API}/${type}/${postId}`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await res.json();

            if (!res.ok) {
                alert(data.message || '요청에 실패했습니다.');
                return;
            }

            setPostActions(prev => ({
                ...prev,
                [postId]: {
                    ...prev[postId],
                    ...(type === 'likes' && { liked: data.liked }),
                    ...(type === 'reposts' && { reposted: data.isReposted }),
                    ...(type === 'bookmarks' && { bookmarked: data.bookmarked })
                }
            }));
        } catch (error) {
            console.error(error);
            alert('서버 연결에 실패했습니다.');
        }
    };

    // 기존 좋아요, 재게시, 북마크 상태 불러오기
    useEffect(() => {
        if (!token || posts.length === 0) return;

        let cancelled = false;

        async function fetchPostActions() {
            try {
                const headers = {
                    Authorization: `Bearer ${token}`
                };

                const bookmarkRes = await fetch(`${API}/bookmarks`, { headers });

                const bookmarkData = bookmarkRes.ok
                    ? await bookmarkRes.json()
                    : [];

                const bookmarkedIds = new Set(
                    (Array.isArray(bookmarkData) ? bookmarkData : [])
                        .map(item => Number(item.POST_ID))
                );

                const results = await Promise.all(
                    posts.map(async post => {
                        const [likeRes, repostRes] = await Promise.all([
                            fetch(`${API}/likes/${post.POST_ID}`, { headers }),
                            fetch(`${API}/reposts/${post.POST_ID}`, { headers })
                        ]);

                        const likeData = likeRes.ok
                            ? await likeRes.json()
                            : {};

                        const repostData = repostRes.ok
                            ? await repostRes.json()
                            : {};

                        return {
                            postId: post.POST_ID,
                            liked: !!likeData.liked,
                            reposted: !!repostData.isReposted,
                            bookmarked: bookmarkedIds.has(Number(post.POST_ID))
                        };
                    })
                );

                if (!cancelled) {
                    const nextActions = {};

                    results.forEach(item => {
                        nextActions[item.postId] = {
                            liked: item.liked,
                            reposted: item.reposted,
                            bookmarked: item.bookmarked
                        };
                    });

                    setPostActions(nextActions);
                }
            } catch (error) {
                console.error('게시글 상태 조회 실패:', error);
            }
        }

        fetchPostActions();

        return () => {
            cancelled = true;
        };
    }, [posts, token]);

    // 추천 순위 조회
    useEffect(() => {
        let cancelled = false;

        async function fetchRecommendations() {
            setLoadingRecommendations(true);

            try {
                const types = ['DRAMA', 'MOVIE', 'ACTOR'];

                const results = await Promise.all(
                    types.map(async type => {
                        const response = await fetch(
                            `${API}/recommendations?type=${type}`
                        );

                        if (!response.ok) {
                            throw new Error(`${type} 추천 목록 조회 실패`);
                        }

                        const data = await response.json();

                        return (Array.isArray(data) ? data : [])
                            .filter(item => Number(item.RECOMMEND_COUNT) > 0)
                            .sort((a, b) => {
                                const countDiff =
                                    Number(b.RECOMMEND_COUNT) -
                                    Number(a.RECOMMEND_COUNT);

                                return countDiff ||
                                    Number(a.CONTENT_ID) - Number(b.CONTENT_ID);
                            })
                            .slice(0, 10);
                    })
                );

                if (!cancelled) {
                    setDramas(results[0]);
                    setMovies(results[1]);
                    setActors(results[2]);
                }
            } catch (error) {
                console.error('추천 순위 조회 실패:', error);

                if (!cancelled) {
                    setDramas([]);
                    setMovies([]);
                    setActors([]);
                }
            } finally {
                if (!cancelled) {
                    setLoadingRecommendations(false);
                }
            }
        }

        fetchRecommendations();

        return () => {
            cancelled = true;
        };
    }, []);

    useEffect(() => {
        setCategory(menuCategory || '전체');
    }, [menuCategory]);

    useEffect(() => {
        return () => {
            attachments.forEach(file => URL.revokeObjectURL(file.url));
        };
    }, [attachments]);

    const categories = [
        '전체',
        ...new Set(posts.map(post => post.CATEGORY_NAME).filter(Boolean))
    ];

    const selectCategories = [
        ...new Set([
            ...categories,
            ...(menuCategory ? [menuCategory] : [])
        ])
    ];

    const filteredPosts = posts.filter(post => {
        const searchText = keyword.trim().toLowerCase();

        const matchKeyword =
            (post.TITLE || '').toLowerCase().includes(searchText) ||
            (post.NICKNAME || '').toLowerCase().includes(searchText);

        const matchCategory =
            category === '전체' ||
            (post.CATEGORY_NAME || '').includes(category);

        return matchKeyword && matchCategory;
    });

    const resetSearch = () => {
        setKeyword('');
        setCategory('전체');
    };

    // 홈에서 바로 게시글 등록
    const handleQuickSubmit = async () => {
        if (!token) {
            alert('로그인이 필요합니다.');
            navigate('/login');
            return;
        }

        if (!writeContent.trim()) {
            alert('내용을 입력해 주세요.');
            return;
        }

        if (attachments.length > 1) {
            alert('현재는 사진 한 장만 등록할 수 있습니다.');
            return;
        }

        if (attachments.some(item => item.type === 'video')) {
            alert('현재는 사진만 등록할 수 있습니다.');
            return;
        }

        setSubmitting(true);

        try {
            let imageUrl = null;

            if (attachments.length > 0) {
                const formData = new FormData();

                formData.append('image', attachments[0].file);
                formData.append('type', 'post');

                const uploadRes = await fetch(`${API}/upload`, {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    body: formData
                });

                const uploadData = await uploadRes.json();

                if (!uploadRes.ok) {
                    throw new Error(uploadData.message || '사진 업로드 실패');
                }

                imageUrl = uploadData.imageUrl;
            }

            const categoryRes = await fetch(`${API}/posts/categories`);
            const categoryData = await categoryRes.json();

            if (!categoryRes.ok || categoryData.length === 0) {
                throw new Error('카테고리를 불러오지 못했습니다.');
            }

            const selectedCategory =
                categoryData.find(
                    item => item.CATEGORY_NAME === category
                ) || categoryData[0];

            const response = await fetch(`${API}/posts`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    categoryId: selectedCategory.CATEGORY_ID,
                    title: writeContent.trim().slice(0, 40),
                    content: writeContent.trim(),
                    imageUrl
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || '게시글 등록에 실패했습니다.'
                );
            }

            alert('게시글이 등록되었습니다!');

            setWriteContent('');
            setAttachments([]);

            const postsRes = await fetch(`${API}/posts`);
            const postsData = await postsRes.json();

            setPosts(Array.isArray(postsData) ? postsData : []);
        } catch (error) {
            alert(error.message || '게시글 등록 중 오류가 발생했습니다.');
        } finally {
            setSubmitting(false);
        }
    };

    const addFiles = (event, type) => {
        const files = Array.from(event.target.files || []);

        const newFiles = files.map(file => ({
            id: `${Date.now()}-${Math.random()}`,
            file,
            type,
            url: URL.createObjectURL(file)
        }));

        setAttachments(prev => [...prev, ...newFiles]);
        event.target.value = '';
    };

    const removeAttachment = id => {
        setAttachments(prev => prev.filter(file => file.id !== id));
    };

    const buttonStyle = {
        color: mainColor,
        borderRadius: 3,
        justifyContent: 'flex-start',
        py: 1.3,
        px: 1.5,
        fontSize: 15,
        fontWeight: 600,
        '& .MuiSvgIcon-root': {
            color: iconColor
        },
        '&:hover': {
            backgroundColor: lightColor
        }
    };

    const dividerStyle = {
        borderColor
    };

    const attachButtonStyle = {
        color: mainColor,
        minWidth: 0,
        borderRadius: 5,
        px: 1.2,
        '& .MuiSvgIcon-root': {
            color: iconColor
        },
        '&:hover': {
            backgroundColor: lightColor
        }
    };

    const recommendationCardProps = {
        loading: loadingRecommendations,
        mainColor,
        whiteColor,
        lightColor,
        borderColor,
        textColor,
        pointColor
    };

    return (
        <Box
            sx={{
                backgroundColor,
                minHeight: '100vh',
                py: { xs: 2, md: 3 },
                px: { xs: 1, md: 2, lg: 2 },
                '& .MuiSvgIcon-root': {
                    color: iconColor
                }
            }}
        >
            <Box
                sx={{
                    maxWidth: 2200,
                    mx: 'auto',
                    display: 'grid',
                    gridTemplateColumns: {
                        xs: '1fr',
                        md: '180px minmax(0, 1fr)',
                        lg: '180px minmax(0, 1fr) 220px'
                    },
                    gap: { xs: 2, md: 2, lg: 2 },
                    alignItems: 'start'
                }}
            >
                {/* 왼쪽 메뉴 */}
                <Stack
                    spacing={2}
                    sx={{
                        display: { xs: 'none', md: 'flex' },
                        position: 'sticky',
                        top: 24
                    }}
                >
                    <Box sx={{ px: 1, py: 1.5 }}>
                        <Stack direction="row" alignItems="center" spacing={1.5}>
                            <Avatar
                                src={
                                    user?.profileImage ||
                                    user?.profileImageUrl ||
                                    user?.PROFILE_IMAGE ||
                                    user?.PROFILE_IMAGE_URL ||
                                    ''
                                }
                                sx={{
                                    width: 46,
                                    height: 46,
                                    bgcolor: mainColor,
                                    color: whiteColor,
                                    fontWeight: 'bold'
                                }}
                            >
                                {user?.nickname
                                    ? user.nickname.charAt(0)
                                    : 'J'}
                            </Avatar>

                            <Box sx={{ minWidth: 0 }}>
                                <Typography fontWeight="bold" noWrap color={mainColor}>
                                    {user?.nickname || 'JungTalk'}
                                </Typography>

                                <Typography variant="caption" color="text.secondary">
                                    중국 드라마 팬 커뮤니티
                                </Typography>
                            </Box>
                        </Stack>

                        <Button
                            fullWidth
                            component={Link}
                            to={token ? '/mypage' : '/login'}
                            variant="outlined"
                            sx={{
                                mt: 2,
                                borderRadius: 5,
                                borderColor: mainColor,
                                color: mainColor,
                                fontWeight: 'bold',
                                '&:hover': {
                                    backgroundColor: lightColor,
                                    borderColor: mainColor
                                }
                            }}
                        >
                            {token ? '내 프로필' : '로그인하기'}
                        </Button>
                    </Box>

                    <Divider sx={dividerStyle} />

                    <Stack spacing={0.5}>
                        <Button
                            component={Link}
                            to="/posts"
                            startIcon={<HomeRoundedIcon />}
                            sx={buttonStyle}
                        >
                            Home
                        </Button>

                        <Button
                            component={Link}
                            to={token ? '/mypage' : '/login'}
                            startIcon={<PersonRoundedIcon />}
                            sx={buttonStyle}
                        >
                            Profile
                        </Button>

                        <Button
                            component={Link}
                            to={token ? '/following' : '/login'}
                            startIcon={<PeopleAltRoundedIcon />}
                            sx={buttonStyle}
                        >
                            Following
                        </Button>

                        <Button
                            component={Link}
                            to={token ? '/mypage' : '/login'}
                            startIcon={<NotificationsNoneRoundedIcon />}
                            sx={buttonStyle}
                        >
                            Notifications
                        </Button>

                        <Button
                            component={Link}
                            to={token ? '/history' : '/login'}
                            startIcon={<HistoryRoundedIcon />}
                            sx={buttonStyle}
                        >
                            History
                        </Button>
                    </Stack>

                    <Button
                        fullWidth
                        component={Link}
                        to={token ? '/posts/add' : '/login'}
                        variant="contained"
                        startIcon={<EditRoundedIcon />}
                        sx={{
                            py: 1.5,
                            borderRadius: 5,
                            backgroundColor: mainColor,
                            color: whiteColor,
                            fontWeight: 'bold',
                            fontSize: 15,
                            boxShadow: 'none',
                            '& .MuiSvgIcon-root': {
                                color: whiteColor
                            },
                            '&:hover': {
                                backgroundColor: '#333333',
                                boxShadow: 'none'
                            }
                        }}
                    >
                        글쓰기
                    </Button>
                </Stack>

                {/* 가운데 게시글 영역 */}
                <Box sx={{ minWidth: 0 }}>

                    {/* 바로 글쓰기 */}
                    <Box
                        sx={{
                            backgroundColor: whiteColor,
                            borderRadius: 3,
                            px: { xs: 2, md: 2.5 },
                            py: 2.5,
                            mb: 2.5,
                            border: `1px solid ${borderColor}`
                        }}
                    >
                        <Stack
                            direction="row"
                            spacing={1.5}
                            alignItems="flex-start"
                        >
                            <Avatar
                                src={
                                    user?.profileImage ||
                                    user?.profileImageUrl ||
                                    user?.PROFILE_IMAGE ||
                                    user?.PROFILE_IMAGE_URL ||
                                    ''
                                }
                                sx={{
                                    width: 44,
                                    height: 44,
                                    bgcolor: mainColor,
                                    color: whiteColor,
                                    fontWeight: 'bold'
                                }}
                            >
                                {user?.nickname
                                    ? user.nickname.charAt(0)
                                    : 'J'}
                            </Avatar>

                            <Box sx={{ flex: 1, minWidth: 0 }}>
                                <TextField
                                    fullWidth
                                    multiline
                                    minRows={3}
                                    maxRows={7}
                                    placeholder={
                                        token
                                            ? '무슨 이야기를 나눠볼까요?'
                                            : '로그인하고 이야기를 나눠보세요.'
                                    }
                                    value={writeContent}
                                    onChange={e => setWriteContent(e.target.value)}
                                    disabled={!token}
                                    variant="standard"
                                    slotProps={{
                                        input: {
                                            disableUnderline: true
                                        }
                                    }}
                                    sx={{
                                        '& textarea': {
                                            fontSize: 16,
                                            lineHeight: 1.8,
                                            color: mainColor
                                        },
                                        '& textarea::placeholder': {
                                            color: '#999999',
                                            opacity: 1
                                        }
                                    }}
                                />

                                {/* 첨부 파일 미리보기 */}
                                {attachments.length > 0 && (
                                    <Box
                                        sx={{
                                            display: 'grid',
                                            gridTemplateColumns:
                                                'repeat(2, minmax(0, 1fr))',
                                            gap: 1,
                                            mt: 1.5
                                        }}
                                    >
                                        {attachments.map(item => (
                                            <Box
                                                key={item.id}
                                                sx={{
                                                    position: 'relative',
                                                    overflow: 'hidden',
                                                    borderRadius: 2,
                                                    backgroundColor: lightColor,
                                                    minHeight: 100
                                                }}
                                            >
                                                {item.type === 'video' ? (
                                                    <Box
                                                        component="video"
                                                        src={item.url}
                                                        controls
                                                        sx={{
                                                            width: '100%',
                                                            maxHeight: 220,
                                                            display: 'block'
                                                        }}
                                                    />
                                                ) : (
                                                    <Box
                                                        component="img"
                                                        src={item.url}
                                                        alt="첨부 미리보기"
                                                        sx={{
                                                            width: '100%',
                                                            maxHeight: 220,
                                                            objectFit: 'cover',
                                                            display: 'block'
                                                        }}
                                                    />
                                                )}

                                                <IconButton
                                                    size="small"
                                                    onClick={() =>
                                                        removeAttachment(item.id)
                                                    }
                                                    sx={{
                                                        position: 'absolute',
                                                        top: 6,
                                                        right: 6,
                                                        backgroundColor:
                                                            'rgba(23,23,23,0.7)',
                                                        color: whiteColor,
                                                        '& .MuiSvgIcon-root': {
                                                            color: whiteColor
                                                        },
                                                        '&:hover': {
                                                            backgroundColor: mainColor
                                                        }
                                                    }}
                                                >
                                                    <CloseRoundedIcon fontSize="small" />
                                                </IconButton>
                                            </Box>
                                        ))}
                                    </Box>
                                )}

                                <Divider sx={{ my: 1.5, ...dividerStyle }} />

                                <input
                                    ref={imageInputRef}
                                    hidden
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={e => addFiles(e, 'image')}
                                />

                                <input
                                    ref={videoInputRef}
                                    hidden
                                    type="file"
                                    accept="video/*"
                                    multiple
                                    onChange={e => addFiles(e, 'video')}
                                />

                                <input
                                    ref={gifInputRef}
                                    hidden
                                    type="file"
                                    accept=".gif,image/gif"
                                    multiple
                                    onChange={e => addFiles(e, 'gif')}
                                />

                                <Stack
                                    direction="row"
                                    alignItems="center"
                                    justifyContent="space-between"
                                    flexWrap="wrap"
                                    gap={1}
                                >
                                    <Stack direction="row" spacing={0.5}>
                                        <Button
                                            startIcon={<ImageRoundedIcon />}
                                            onClick={() =>
                                                imageInputRef.current?.click()
                                            }
                                            sx={attachButtonStyle}
                                            disabled={!token}
                                        >
                                            사진
                                        </Button>

                                        <Button
                                            startIcon={<VideocamRoundedIcon />}
                                            onClick={() =>
                                                videoInputRef.current?.click()
                                            }
                                            sx={attachButtonStyle}
                                            disabled={!token}
                                        >
                                            동영상
                                        </Button>

                                        <Button
                                            startIcon={<GifBoxRoundedIcon />}
                                            onClick={() =>
                                                gifInputRef.current?.click()
                                            }
                                            sx={attachButtonStyle}
                                            disabled={!token}
                                        >
                                            GIF
                                        </Button>
                                    </Stack>

                                    <Button
                                        onClick={handleQuickSubmit}
                                        variant="contained"
                                        disabled={submitting}
                                        startIcon={<EditRoundedIcon />}
                                        sx={{
                                            borderRadius: 5,
                                            px: 3,
                                            py: 1,
                                            backgroundColor: mainColor,
                                            color: whiteColor,
                                            fontWeight: 'bold',
                                            boxShadow: 'none',
                                            '& .MuiSvgIcon-root': {
                                                color: whiteColor
                                            },
                                            '&:hover': {
                                                backgroundColor: '#333333',
                                                boxShadow: 'none'
                                            }
                                        }}
                                    >
                                        {submitting ? '등록 중...' : '등록하기'}
                                    </Button>
                                </Stack>
                            </Box>
                        </Stack>
                    </Box>

                    {/* 카테고리 */}
                    <Box
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            overflowX: 'auto',
                            py: 0.5,
                            mb: 1.5,
                            '&::-webkit-scrollbar': {
                                display: 'none'
                            }
                        }}
                    >
                        {selectCategories.map(item => (
                            <Button
                                key={item}
                                onClick={() => setCategory(item)}
                                sx={{
                                    flexShrink: 0,
                                    borderRadius: 5,
                                    px: 2,
                                    fontWeight:
                                        category === item ? 'bold' : 'medium',
                                    color:
                                        category === item
                                            ? whiteColor
                                            : mainColor,
                                    backgroundColor:
                                        category === item
                                            ? mainColor
                                            : whiteColor,
                                    border: `1px solid ${borderColor}`,
                                    '&:hover': {
                                        backgroundColor:
                                            category === item
                                                ? '#333333'
                                                : lightColor
                                    }
                                }}
                            >
                                {item}
                            </Button>
                        ))}
                    </Box>

                    <Divider sx={{ mb: 1.5, ...dividerStyle }} />

                    {!loading && !message && (
                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', px: 1, py: 1 }}
                        >
                            전체 {posts.length}개 · 검색 결과 {filteredPosts.length}개
                        </Typography>
                    )}

                    {message && (
                        <Typography color="error" sx={{ p: 2 }}>
                            {message}
                        </Typography>
                    )}

                    {loading ? (
                        <Box sx={{ textAlign: 'center', py: 6 }}>
                            <CircularProgress
                                sx={{ color: pointColor }}
                                size={30}
                            />
                        </Box>
                    ) : message ? null : posts.length === 0 ? (
                        <Box sx={{ textAlign: 'center', py: 7 }}>
                            <ForumRoundedIcon
                                sx={{
                                    fontSize: 45,
                                    color: pointColor,
                                    mb: 1
                                }}
                            />

                            <Typography color="text.secondary">
                                아직 게시글이 없습니다.
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mt: 0.5 }}
                            >
                                첫 번째 이야기를 작성해 보세요!
                            </Typography>
                        </Box>
                    ) : filteredPosts.length === 0 ? (
                        <Box sx={{ textAlign: 'center', py: 6 }}>
                            <Typography color="text.secondary">
                                검색 결과가 없습니다.
                            </Typography>
                        </Box>
                    ) : (
                        <Stack>
                            {filteredPosts.map(post => (
                                <Box key={post.POST_ID}>
                                    <ListItemButton
                                        component={Link}
                                        to={`/posts/${post.POST_ID}`}
                                        sx={{
                                            display: 'block',
                                            py: 2.5,
                                            px: 2,
                                            borderRadius: 2,
                                            '&:hover': {
                                                backgroundColor: lightColor
                                            }
                                        }}
                                    >
                                        <Stack
                                            direction="row"
                                            alignItems="center"
                                            spacing={1.5}
                                            mb={1.5}
                                        >
                                            <Avatar
                                                sx={{
                                                    bgcolor: mainColor,
                                                    color: whiteColor,
                                                    width: 42,
                                                    height: 42,
                                                    fontWeight: 'bold'
                                                }}
                                            >
                                                {post.NICKNAME
                                                    ? post.NICKNAME.charAt(0)
                                                    : 'J'}
                                            </Avatar>

                                            <Box>
                                                <Typography
                                                    fontWeight="bold"
                                                    color={mainColor}
                                                >
                                                    {post.NICKNAME || '익명'}
                                                </Typography>

                                                <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                >
                                                    {formatDate(post.CREATED_AT)}
                                                    {' · '}
                                                    {post.CATEGORY_NAME || '일반'}
                                                </Typography>
                                            </Box>
                                        </Stack>

                                        <Typography
                                            variant="h6"
                                            fontWeight="bold"
                                            sx={{
                                                color: textColor,
                                                mb: 1,
                                                overflowWrap: 'anywhere'
                                            }}
                                        >
                                            {post.TITLE}
                                        </Typography>

                                        {post.CONTENT && (
                                            <Typography
                                                variant="body2"
                                                color="text.secondary"
                                                sx={{
                                                    mb: 1.5,
                                                    lineHeight: 1.8,
                                                    display: '-webkit-box',
                                                    WebkitLineClamp: 3,
                                                    WebkitBoxOrient: 'vertical',
                                                    overflow: 'hidden',
                                                    whiteSpace: 'pre-wrap'
                                                }}
                                            >
                                                {post.CONTENT}
                                            </Typography>
                                        )}

                                        {/* 게시글 이미지 */}
                                        {post.IMAGE_URL && (
                                            <Box
                                                component="img"
                                                src={post.IMAGE_URL}
                                                alt="게시글 이미지"
                                                onError={e => {
                                                    e.currentTarget.style.display =
                                                        'none';
                                                }}
                                                sx={{
                                                    display: 'block',
                                                    width: '100%',
                                                    maxHeight: 500,
                                                    objectFit: 'contain',
                                                    borderRadius: 2,
                                                    backgroundColor: lightColor,
                                                    mb: 1.5
                                                }}
                                            />
                                        )}

                                        <Chip
                                            label={
                                                post.CATEGORY_NAME || '일반'
                                            }
                                            size="small"
                                            sx={{
                                                backgroundColor: lightColor,
                                                color: mainColor,
                                                fontWeight: 'bold'
                                            }}
                                        />
                                    </ListItemButton>

                                    {/* 게시글 버튼 */}
                                    <Stack
                                        direction="row"
                                        spacing={2}
                                        alignItems="center"
                                        sx={{ px: 2, py: 1 }}
                                    >
                                        {/* 좋아요 */}
                                        <IconButton
                                            size="small"
                                            onClick={() =>
                                                handleFeedAction(
                                                    'likes',
                                                    post.POST_ID
                                                )
                                            }
                                            sx={{
                                                '& .MuiSvgIcon-root': {
                                                    color:
                                                        postActions[post.POST_ID]
                                                            ?.liked
                                                            ? '#E53935'
                                                            : iconColor
                                                }
                                            }}
                                        >
                                            {postActions[post.POST_ID]?.liked
                                                ? <FavoriteRoundedIcon />
                                                : <FavoriteBorderRoundedIcon />}
                                        </IconButton>

                                        {/* 댓글 */}
                                        <IconButton
                                            size="small"
                                            onClick={() =>
                                                navigate(
                                                    `/posts/${post.POST_ID}`
                                                )
                                            }
                                            sx={{
                                                '& .MuiSvgIcon-root': {
                                                    color: iconColor
                                                }
                                            }}
                                        >
                                            <ChatBubbleOutlineRoundedIcon />
                                        </IconButton>

                                        {/* 재게시 */}
                                        <IconButton
                                            size="small"
                                            onClick={() =>
                                                handleFeedAction(
                                                    'reposts',
                                                    post.POST_ID
                                                )
                                            }
                                            sx={{
                                                '& .MuiSvgIcon-root': {
                                                    color:
                                                        postActions[post.POST_ID]
                                                            ?.reposted
                                                            ? '#2E7D32'
                                                            : iconColor
                                                }
                                            }}
                                        >
                                            <RepeatRoundedIcon />
                                        </IconButton>

                                        {/* 북마크 */}
                                        <IconButton
                                            size="small"
                                            onClick={() =>
                                                handleFeedAction(
                                                    'bookmarks',
                                                    post.POST_ID
                                                )
                                            }
                                            sx={{
                                                '& .MuiSvgIcon-root': {
                                                    color:
                                                        postActions[post.POST_ID]
                                                            ?.bookmarked
                                                            ? '#1976D2'
                                                            : iconColor
                                                }
                                            }}
                                        >
                                            {postActions[post.POST_ID]
                                                ?.bookmarked
                                                ? <BookmarkRoundedIcon />
                                                : <BookmarkBorderRoundedIcon />}
                                        </IconButton>
                                    </Stack>

                                    <Divider sx={dividerStyle} />
                                </Box>
                            ))}
                        </Stack>
                    )}
                </Box>

                {/* 오른쪽 영역 */}
                <Stack
                    spacing={2}
                    sx={{
                        display: { xs: 'none', lg: 'flex' },
                        position: 'sticky',
                        top: 24
                    }}
                >
                    {/* 검색 */}
                    <TextField
                        fullWidth
                        size="small"
                        placeholder="중드톡 검색"
                        value={keyword}
                        onChange={e => setKeyword(e.target.value)}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <SearchRoundedIcon
                                        sx={{ color: pointColor, mr: 1 }}
                                    />
                                )
                            }
                        }}
                        sx={{
                            '& .MuiOutlinedInput-root': {
                                borderRadius: 5,
                                backgroundColor: whiteColor,
                                '& fieldset': { borderColor },
                                '&:hover fieldset': {
                                    borderColor: pointColor
                                },
                                '&.Mui-focused fieldset': {
                                    borderColor: pointColor
                                }
                            }
                        }}
                    />

                    {keyword && (
                        <Button
                            onClick={resetSearch}
                            size="small"
                            sx={{
                                alignSelf: 'flex-end',
                                color: pointColor,
                                mt: -2
                            }}
                        >
                            검색 초기화
                        </Button>
                    )}

                    {/* 추천 드라마 */}
                    <RecommendationRanking
                        {...recommendationCardProps}
                        title="추천 드라마 TOP 5"
                        icon={
                            <MovieRoundedIcon
                                sx={{ verticalAlign: 'middle', mr: 1 }}
                            />
                        }
                        items={dramas}
                        emptyMessage="아직 추천된 드라마가 없습니다."
                    />

                    {/* 추천 영화 */}
                    <RecommendationRanking
                        {...recommendationCardProps}
                        title="추천 영화 TOP 5"
                        icon={
                            <LocalMoviesRoundedIcon
                                sx={{ verticalAlign: 'middle', mr: 1 }}
                            />
                        }
                        items={movies}
                        emptyMessage="아직 추천된 영화가 없습니다."
                    />

                    {/* 배우 랭킹 */}
                    <RecommendationRanking
                        {...recommendationCardProps}
                        title="배우 랭킹 TOP 5"
                        icon={
                            <TrendingUpRoundedIcon
                                sx={{ verticalAlign: 'middle', mr: 1 }}
                            />
                        }
                        items={actors}
                        emptyMessage="아직 추천된 배우가 없습니다."
                    />

                    {/* 최근 게시글 */}
                    <Paper
                        sx={{
                            p: 2.2,
                            borderRadius: 2,
                            backgroundColor: whiteColor,
                            border: `1px solid ${borderColor}`,
                            boxShadow: 'none'
                        }}
                    >
                        <Typography
                            sx={{
                                fontWeight: 'bold',
                                fontSize: 16,
                                color: mainColor,
                                mb: 1.5
                            }}
                        >
                            최근 게시글
                        </Typography>

                        {posts.length === 0 ? (
                            <Typography
                                variant="body2"
                                color="text.secondary"
                            >
                                아직 게시글이 없습니다.
                            </Typography>
                        ) : (
                            posts.slice(0, 5).map(post => (
                                <Box
                                    key={post.POST_ID}
                                    component={Link}
                                    to={`/posts/${post.POST_ID}`}
                                    sx={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        py: 1,
                                        textDecoration: 'none',
                                        color: textColor,
                                        borderBottom: `1px solid ${borderColor}`,
                                        '&:last-child': {
                                            borderBottom: 'none'
                                        },
                                        '&:hover': {
                                            backgroundColor: lightColor
                                        }
                                    }}
                                >
                                    <Box sx={{ minWidth: 0 }}>
                                        <Typography
                                            variant="body2"
                                            fontWeight="bold"
                                            noWrap
                                        >
                                            {post.TITLE}
                                        </Typography>

                                        <Typography
                                            variant="caption"
                                            color="text.secondary"
                                            noWrap
                                            display="block"
                                        >
                                            {post.NICKNAME}
                                        </Typography>
                                    </Box>
                                </Box>
                            ))
                        )}
                    </Paper>

                    {/* 커뮤니티 안내 */}
                    <Box sx={{ px: 1, py: 1 }}>
                        <Typography
                            fontWeight="bold"
                            color={mainColor}
                            mb={1}
                        >
                            중드톡 커뮤니티 안내
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ lineHeight: 2 }}
                        >
                            서로 존중하며 대화해 주세요.

                            <br />

                            즐거운 팬 커뮤니티를 함께 만들어요.
                        </Typography>
                    </Box>
                </Stack>
            </Box>
        </Box>
    );
}

export default Posts;