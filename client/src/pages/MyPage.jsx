
import { useEffect, useState, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import {
    Box, Button, Typography, Divider, Tabs, Tab,
    Avatar, Stack, Paper, TextField, Chip,
    IconButton, CircularProgress, Dialog,
    DialogTitle, DialogContent, List, ListItem,
    ListItemText
} from '@mui/material';

import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import MovieRoundedIcon from '@mui/icons-material/MovieRounded';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import LocalMoviesRoundedIcon from '@mui/icons-material/LocalMoviesRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ImageRoundedIcon from '@mui/icons-material/ImageRounded';

const API = 'http://localhost:3000/api';

const mainColor = '#171717';
const backgroundColor = '#FAF8F5';
const whiteColor = '#FFFFFF';
const lightColor = '#F1EAE2';
const borderColor = '#E8DED3';
const textColor = '#24211E';
const pointColor = '#A1846A';
const iconColor = '#A1846A';

const recommendationTypes = [
    { label: '드라마', value: 'DRAMA' },
    { label: '영화', value: 'MOVIE' },
    { label: '배우', value: 'ACTOR' }
];

function formatDate(value) {
    if (!value) return '';

    const date = new Date(value);

    return Number.isNaN(date.getTime())
        ? ''
        : date.toLocaleDateString('ko-KR');
}

function MyPage() {
    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem('user') || 'null');
    const token = localStorage.getItem('token');

    const headers = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json'
    };

    // 내 활동
    const [posts, setPosts] = useState([]);
    const [reposts, setReposts] = useState([]);
    const [tab, setTab] = useState(0);

    // 팔로워 / 팔로잉
    const [followInfo, setFollowInfo] = useState({
        followerCount: 0,
        followingCount: 0
    });

    const [open, setOpen] = useState(false);
    const [listTitle, setListTitle] = useState('');
    const [memberList, setMemberList] = useState([]);

    // 추천 콘텐츠
    const [recommendTab, setRecommendTab] = useState(0);
    const [myRecommendations, setMyRecommendations] = useState([]);
    const [loadingRecommendations, setLoadingRecommendations] = useState(false);

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');

    // 포스터 업로드
    const [posterFile, setPosterFile] = useState(null);
    const [posterPreview, setPosterPreview] = useState('');
    const posterInputRef = useRef(null);

    // 프로필 및 배너 이미지
    const [profileImage, setProfileImage] = useState('');
    const [bannerImage, setBannerImage] = useState('');

    const profileInputRef = useRef(null);
    const bannerInputRef = useRef(null);
    const [uploadingImage, setUploadingImage] = useState(false);

    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');

    const currentType = recommendationTypes[recommendTab].value;

    // 내 프로필 및 배너 이미지 조회
    const loadProfileImages = async () => {
        try {
            const response = await fetch(
                `${API}/users/${user.userId}/profile`
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.message || '프로필 조회 실패');
            }

            setProfileImage(data.user.PROFILE_IMAGE || '');
            setBannerImage(data.user.BANNER_IMAGE || '');

        } catch (error) {
            console.error('프로필 이미지 조회 실패:', error);
        }
    };

    // 내 게시글 / 리포스트 / 팔로우 정보
    const loadData = async () => {
        try {
            const [postRes, repostRes, followRes] = await Promise.all([
                fetch(`${API}/users/my-posts`, { headers }),
                fetch(`${API}/users/my-reposts`, { headers }),
                fetch(`${API}/follows/${user.userId}`)
            ]);

            const postData = await postRes.json();
            const repostData = await repostRes.json();
            const followData = await followRes.json();

            setPosts(Array.isArray(postData) ? postData : []);
            setReposts(Array.isArray(repostData) ? repostData : []);
            setFollowInfo(followData);

        } catch (error) {
            console.error('마이페이지 조회 실패:', error);
        }
    };

    // 내가 추천한 콘텐츠 조회
    const loadMyRecommendations = async () => {
        setLoadingRecommendations(true);

        try {
            const response = await fetch(
                `${API}/recommendations/mine`,
                { headers }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || '추천 목록 조회 실패');
            }

            setMyRecommendations(Array.isArray(data) ? data : []);

        } catch (error) {
            console.error('추천 목록 조회 실패:', error);
            setMessage(error.message);
        } finally {
            setLoadingRecommendations(false);
        }
    };

    // 로그인 확인 및 데이터 조회
    useEffect(() => {
        if (!token || !user) {
            navigate('/login');
            return;
        }

        loadData();
        loadMyRecommendations();
        loadProfileImages();

    }, []);

    // 포스터 미리보기 주소 정리
    useEffect(() => {
        return () => {
            if (posterPreview) {
                URL.revokeObjectURL(posterPreview);
            }
        };
    }, [posterPreview]);

    // 프로필 / 배너 이미지 업로드
    const handleProfileImageUpload = async (e, type) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setMessage('이미지 파일만 선택해 주세요.');
            e.target.value = '';
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setMessage('이미지는 10MB 이하만 가능합니다.');
            e.target.value = '';
            return;
        }

        setUploadingImage(true);
        setMessage('');

        try {
            const formData = new FormData();

            formData.append('image', file);
            formData.append('type', 'profile');

            const uploadResponse = await fetch(`${API}/upload`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`
                },
                body: formData
            });

            const uploadData = await uploadResponse.json();

            if (!uploadResponse.ok) {
                throw new Error(uploadData.message || '이미지 업로드 실패');
            }

            const isBanner = type === 'banner';

            const saveResponse = await fetch(
                isBanner
                    ? `${API}/users/profile/banner`
                    : `${API}/users/profile/image`,
                {
                    method: 'PUT',
                    headers,
                    body: JSON.stringify({
                        imageUrl: uploadData.imageUrl
                    })
                }
            );

            const saveData = await saveResponse.json();

            if (!saveResponse.ok) {
                throw new Error(saveData.message || '이미지 저장 실패');
            }

            if (isBanner) {
                setBannerImage(uploadData.imageUrl);
            } else {
                setProfileImage(uploadData.imageUrl);
            }

            setMessage(
                isBanner
                    ? '배너 이미지가 변경되었습니다.'
                    : '프로필 이미지가 변경되었습니다.'
            );

        } catch (error) {
            console.error('이미지 업로드 실패:', error);
            setMessage(error.message);
        } finally {
            setUploadingImage(false);
            e.target.value = '';
        }
    };

    // 포스터 이미지 선택
    const handlePosterChange = (e) => {
        const file = e.target.files?.[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            setMessage('이미지 파일만 선택해 주세요.');
            e.target.value = '';
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            setMessage('이미지는 10MB 이하만 가능합니다.');
            e.target.value = '';
            return;
        }

        setPosterFile(file);
        setPosterPreview(URL.createObjectURL(file));
        setMessage('');

        e.target.value = '';
    };

    // 추천 콘텐츠 등록
    const addRecommendation = async () => {
        if (!title.trim()) {
            setMessage('이름을 입력해 주세요.');
            return;
        }

        setSaving(true);
        setMessage('');

        try {
            let posterUrl = '';

            if (posterFile) {
                const formData = new FormData();

                formData.append('image', posterFile);
                formData.append('type', 'post');

                const uploadResponse = await fetch(`${API}/upload`, {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`
                    },
                    body: formData
                });

                const uploadData = await uploadResponse.json();

                if (!uploadResponse.ok) {
                    throw new Error(uploadData.message || '이미지 업로드 실패');
                }

                posterUrl = uploadData.imageUrl;
            }

            const response = await fetch(`${API}/recommendations`, {
                method: 'POST',
                headers,
                body: JSON.stringify({
                    contentType: currentType,
                    title: title.trim(),
                    description: description.trim(),
                    posterUrl
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || '추천 등록 실패');
            }

            setTitle('');
            setDescription('');
            setPosterFile(null);
            setPosterPreview('');
            setMessage('추천 콘텐츠가 등록되었습니다.');

            await loadMyRecommendations();

        } catch (error) {
            setMessage(error.message);
        } finally {
            setSaving(false);
        }
    };

    // 내가 추천한 콘텐츠 취소
    const removeRecommendation = async (contentId) => {
        if (!window.confirm('이 추천을 취소할까요?')) return;

        try {
            const response = await fetch(
                `${API}/recommendations/mine/${contentId}`,
                {
                    method: 'DELETE',
                    headers
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || '추천 취소 실패');
            }

            setMessage('추천이 취소되었습니다.');
            await loadMyRecommendations();

        } catch (error) {
            setMessage(error.message);
        }
    };

    // 팔로워 / 팔로잉 목록
    const openFollowList = async (type) => {
        try {
            const url = type === 'followers' ? 'followers' : 'following';

            const response = await fetch(
                `${API}/follows/${user.userId}/${url}`
            );

            const data = await response.json();

            setMemberList(Array.isArray(data) ? data : data.list || []);
            setListTitle(type === 'followers' ? '팔로워' : '팔로잉');
            setOpen(true);

        } catch (error) {
            console.error('회원 목록 조회 실패:', error);
        }
    };

    const currentList = tab === 0 ? posts : reposts;

    const filteredRecommendations = myRecommendations.filter(
        item => item.CONTENT_TYPE === currentType
    );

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

    const recommendationCardStyle = {
        p: 2.2,
        borderRadius: 2,
        backgroundColor: whiteColor,
        border: `1px solid ${borderColor}`,
        boxShadow: 'none'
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
                {/* 왼쪽 기본 사이드바 */}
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
                                src={profileImage || undefined}
                                sx={{
                                    width: 46,
                                    height: 46,
                                    bgcolor: mainColor,
                                    color: whiteColor,
                                    fontWeight: 'bold'
                                }}
                            >
                                {!profileImage && (user?.nickname?.charAt(0) || 'J')}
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

                    <Divider sx={{ borderColor }} />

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
                            sx={{
                                ...buttonStyle,
                                backgroundColor: lightColor
                            }}
                        >
                            Profile
                        </Button>

                        <Button
                            component={Link}
                            to={token ? '/mypage' : '/login'}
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

                {/* 가운데 마이페이지 */}
                <Box sx={{ minWidth: 0 }}>
                    {/* 프로필 배너 영역 */}
                    <Paper
                        elevation={0}
                        sx={{
                            mb: 2,
                            border: `1px solid ${borderColor}`,
                            borderRadius: 3,
                            overflow: 'hidden',
                            backgroundColor: whiteColor
                        }}
                    >
                        {/* 배너 이미지 */}
                        <Box
                            sx={{
                                height: { xs: 140, md: 190 },
                                backgroundColor: '#D8C9B9',
                                backgroundImage: bannerImage
                                    ? `url("${bannerImage}")`
                                    : 'linear-gradient(135deg, #D8C9B9, #A1846A)',
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                position: 'relative'
                            }}
                        >
                            <input
                                ref={bannerInputRef}
                                type="file"
                                accept="image/*"
                                hidden
                                onChange={e => handleProfileImageUpload(e, 'banner')}
                            />

                            <Button
                                size="small"
                                variant="contained"
                                startIcon={<ImageRoundedIcon />}
                                onClick={() => bannerInputRef.current?.click()}
                                disabled={uploadingImage}
                                sx={{
                                    position: 'absolute',
                                    right: 16,
                                    bottom: 16,
                                    borderRadius: 5,
                                    backgroundColor: 'rgba(23,23,23,0.8)',
                                    color: whiteColor,
                                    '&:hover': {
                                        backgroundColor: mainColor
                                    }
                                }}
                            >
                                배너 변경
                            </Button>
                        </Box>

                        {/* 프로필 정보 */}
                        <Box sx={{ px: { xs: 2, md: 3 }, pb: 3 }}>
                            <Stack
                                direction="row"
                                alignItems="flex-start"
                                spacing={2}
                                sx={{
                                    mb: 2,
                                    position: 'relative'
                                }}
                            >
                                {/* 프로필 이미지만 배너와 겹치게 설정 */}
                                <Box
                                    sx={{
                                        position: 'relative',
                                        flexShrink: 0,
                                        mt: '-48px',
                                        zIndex: 1
                                    }}
                                >
                                    <Avatar
                                        src={profileImage || undefined}
                                        sx={{
                                            width: { xs: 90, md: 112 },
                                            height: { xs: 90, md: 112 },
                                            bgcolor: mainColor,
                                            color: whiteColor,
                                            fontSize: 38,
                                            fontWeight: 'bold',
                                            border: '5px solid white'
                                        }}
                                    >
                                        {!profileImage && (user?.nickname?.charAt(0) || 'J')}
                                    </Avatar>

                                    <input
                                        ref={profileInputRef}
                                        type="file"
                                        accept="image/*"
                                        hidden
                                        onChange={e => handleProfileImageUpload(e, 'profile')}
                                    />

                                    <IconButton
                                        onClick={() => profileInputRef.current?.click()}
                                        disabled={uploadingImage}
                                        sx={{
                                            position: 'absolute',
                                            right: 0,
                                            bottom: 0,
                                            backgroundColor: whiteColor,
                                            border: `1px solid ${borderColor}`,
                                            '&:hover': {
                                                backgroundColor: lightColor
                                            }
                                        }}
                                    >
                                        <EditRoundedIcon fontSize="small" />
                                    </IconButton>
                                </Box>

                                {/* 닉네임과 아이디는 배너 아래에 고정 */}
                                <Box
                                    sx={{
                                        pt: 1.5,
                                        minWidth: 0,
                                        flex: 1
                                    }}
                                >
                                    <Typography
                                        variant="h5"
                                        sx={{
                                            fontWeight: 800,
                                            color: mainColor,
                                            textAlign: 'left',
                                            overflowWrap: 'anywhere'
                                        }}
                                    >
                                        {user?.nickname || '회원'}
                                    </Typography>

                                    <Typography
                                        variant="body2"
                                        sx={{
                                            color: '#8A8178',
                                            textAlign: 'left',
                                            mt: 0.3
                                        }}
                                    >
                                        @{user?.loginId || 'jungtalk'}
                                    </Typography>
                                </Box>
                            </Stack>

                            {uploadingImage && (
                                <Stack direction="row" spacing={1} alignItems="center" mb={2}>
                                    <CircularProgress size={18} />
                                    <Typography variant="caption" color="text.secondary">
                                        이미지 업로드 중...
                                    </Typography>
                                </Stack>
                            )}

                            <Divider sx={{ my: 2, borderColor }} />

                            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                                <Chip
                                    label={`게시글 ${posts.length}`}
                                    sx={{ backgroundColor: lightColor, color: textColor }}
                                />

                                <Chip
                                    label={`리포스트 ${reposts.length}`}
                                    sx={{ backgroundColor: lightColor, color: textColor }}
                                />

                                <Chip
                                    label={`팔로워 ${followInfo.followerCount || 0}`}
                                    onClick={() => openFollowList('followers')}
                                    sx={{
                                        backgroundColor: lightColor,
                                        color: textColor,
                                        cursor: 'pointer'
                                    }}
                                />

                                <Chip
                                    label={`팔로잉 ${followInfo.followingCount || 0}`}
                                    onClick={() => openFollowList('following')}
                                    sx={{
                                        backgroundColor: lightColor,
                                        color: textColor,
                                        cursor: 'pointer'
                                    }}
                                />
                            </Stack>

                            {message && (
                                <Typography
                                    variant="caption"
                                    color={
                                        message.includes('변경되었습니다') ||
                                            message.includes('등록되었습니다') ||
                                            message.includes('취소되었습니다')
                                            ? 'success.main'
                                            : 'error.main'
                                    }
                                    sx={{ display: 'block', mt: 1.5 }}
                                >
                                    {message}
                                </Typography>
                            )}
                        </Box>
                    </Paper>

                    {/* 내 게시글 / 리포스트 */}
                    <Paper
                        elevation={0}
                        sx={{
                            border: `1px solid ${borderColor}`,
                            borderRadius: 3,
                            overflow: 'hidden',
                            backgroundColor: whiteColor
                        }}
                    >
                        <Tabs
                            value={tab}
                            onChange={(e, value) => setTab(value)}
                            variant="fullWidth"
                            sx={{
                                '& .Mui-selected': {
                                    color: `${mainColor} !important`,
                                    fontWeight: 'bold'
                                },
                                '& .MuiTabs-indicator': {
                                    backgroundColor: mainColor
                                }
                            }}
                        >
                            <Tab label="내 게시글" />
                            <Tab label="리포스트" />
                        </Tabs>

                        <Divider sx={{ borderColor }} />

                        {currentList.length === 0 ? (
                            <Box sx={{ textAlign: 'center', py: 7 }}>
                                <Typography color="text.secondary">
                                    {tab === 0
                                        ? '아직 작성한 게시글이 없습니다.'
                                        : '아직 리포스트한 게시글이 없습니다.'}
                                </Typography>
                            </Box>
                        ) : (
                            <Stack>
                                {currentList.map(post => (
                                    <Box key={post.POST_ID}>
                                        <Box
                                            component={Link}
                                            to={`/posts/${post.POST_ID}`}
                                            sx={{
                                                display: 'block',
                                                p: 2.5,
                                                textDecoration: 'none',
                                                color: textColor,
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
                                                    src={post.PROFILE_IMAGE || undefined}
                                                    sx={{
                                                        bgcolor: mainColor,
                                                        color: whiteColor,
                                                        width: 42,
                                                        height: 42,
                                                        fontWeight: 'bold'
                                                    }}
                                                >
                                                    {!post.PROFILE_IMAGE &&
                                                        (post.NICKNAME?.charAt(0) || 'J')}
                                                </Avatar>

                                                <Box>
                                                    <Typography fontWeight="bold">
                                                        {post.NICKNAME || user?.nickname}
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
                                                sx={{ overflowWrap: 'anywhere' }}
                                            >
                                                {post.TITLE}
                                            </Typography>

                                            {post.CONTENT && (
                                                <Typography
                                                    variant="body2"
                                                    color="text.secondary"
                                                    sx={{
                                                        mt: 1,
                                                        lineHeight: 1.8,
                                                        whiteSpace: 'pre-wrap',
                                                        display: '-webkit-box',
                                                        WebkitLineClamp: 3,
                                                        WebkitBoxOrient: 'vertical',
                                                        overflow: 'hidden'
                                                    }}
                                                >
                                                    {post.CONTENT}
                                                </Typography>
                                            )}

                                            {post.CATEGORY_NAME && (
                                                <Chip
                                                    label={post.CATEGORY_NAME}
                                                    size="small"
                                                    sx={{
                                                        mt: 1.5,
                                                        backgroundColor: lightColor,
                                                        color: mainColor
                                                    }}
                                                />
                                            )}
                                        </Box>

                                        <Divider sx={{ borderColor }} />
                                    </Box>
                                ))}
                            </Stack>
                        )}
                    </Paper>
                </Box>

                {/* 오른쪽 추천 콘텐츠 영역 */}
                <Stack
                    spacing={2}
                    sx={{
                        position: { xs: 'static', lg: 'sticky' },
                        top: 24,
                        minWidth: 0
                    }}
                >
                    <Paper sx={recommendationCardStyle}>
                        <Typography fontWeight="bold" fontSize={17} color={mainColor}>
                            나의 추천 콘텐츠
                        </Typography>

                        <Typography
                            variant="body2"
                            color="text.secondary"
                            sx={{ mt: 0.5, lineHeight: 1.7 }}
                        >
                            좋아하는 중국 드라마와 영화, 배우를 공유해 보세요.
                        </Typography>

                        <Tabs
                            value={recommendTab}
                            onChange={(e, value) => {
                                setRecommendTab(value);
                                setMessage('');
                            }}
                            variant="fullWidth"
                            sx={{
                                mt: 2,
                                minHeight: 42,
                                '& .MuiTab-root': {
                                    minWidth: 0,
                                    minHeight: 42,
                                    px: 0.5,
                                    fontSize: 13
                                },
                                '& .Mui-selected': {
                                    color: `${mainColor} !important`,
                                    fontWeight: 'bold'
                                },
                                '& .MuiTabs-indicator': {
                                    backgroundColor: mainColor
                                }
                            }}
                        >
                            {recommendationTypes.map(item => (
                                <Tab key={item.value} label={item.label} />
                            ))}
                        </Tabs>

                        <Divider sx={{ my: 2, borderColor }} />

                        <Typography fontWeight="bold" sx={{ mb: 1.5 }}>
                            {recommendationTypes[recommendTab].label} 등록
                        </Typography>

                        <Stack spacing={1.5}>
                            <TextField
                                fullWidth
                                size="small"
                                label={currentType === 'ACTOR' ? '배우 이름' : '작품 제목'}
                                placeholder={
                                    currentType === 'DRAMA'
                                        ? '예: 장상사'
                                        : currentType === 'MOVIE'
                                            ? '예: 만강홍'
                                            : '예: 양쯔'
                                }
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                sx={{
                                    '& .MuiOutlinedInput-root': {
                                        backgroundColor: '#FFFFFF',
                                        '&.Mui-focused fieldset': {
                                            borderColor: pointColor
                                        }
                                    },
                                    '& label.Mui-focused': {
                                        color: pointColor
                                    }
                                }}
                            />

                            {currentType !== 'ACTOR' && (
                                <>
                                    <TextField
                                        fullWidth
                                        size="small"
                                        label="작품 소개 (선택)"
                                        multiline
                                        minRows={2}
                                        value={description}
                                        onChange={e => setDescription(e.target.value)}
                                        sx={{
                                            '& .MuiOutlinedInput-root.Mui-focused fieldset': {
                                                borderColor: pointColor
                                            }
                                        }}
                                    />

                                    <input
                                        ref={posterInputRef}
                                        type="file"
                                        accept="image/*"
                                        hidden
                                        onChange={handlePosterChange}
                                    />

                                    <Button
                                        fullWidth
                                        variant="outlined"
                                        startIcon={<ImageRoundedIcon />}
                                        onClick={() => posterInputRef.current?.click()}
                                        sx={{
                                            borderColor: pointColor,
                                            color: mainColor,
                                            borderRadius: 2
                                        }}
                                    >
                                        이미지 업로드
                                    </Button>

                                    {posterPreview && (
                                        <Box
                                            component="img"
                                            src={posterPreview}
                                            alt="포스터 미리보기"
                                            sx={{
                                                display: 'block',
                                                width: 110,
                                                height: 145,
                                                objectFit: 'cover',
                                                borderRadius: 2,
                                                border: `1px solid ${borderColor}`
                                            }}
                                        />
                                    )}
                                </>
                            )}

                            <Button
                                fullWidth
                                variant="contained"
                                startIcon={<AddRoundedIcon />}
                                onClick={addRecommendation}
                                disabled={saving}
                                sx={{
                                    py: 1.2,
                                    borderRadius: 5,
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
                                {saving ? '등록 중...' : '추천 등록하기'}
                            </Button>

                            {message && (
                                <Typography
                                    variant="caption"
                                    color={
                                        message.includes('등록되었습니다') ||
                                            message.includes('취소되었습니다') ||
                                            message.includes('변경되었습니다')
                                            ? 'success.main'
                                            : 'error.main'
                                    }
                                >
                                    {message}
                                </Typography>
                            )}
                        </Stack>
                    </Paper>

                    {/* 내가 추천한 목록 */}
                    <Paper sx={recommendationCardStyle}>
                        <Stack
                            direction="row"
                            alignItems="center"
                            justifyContent="space-between"
                            sx={{ mb: 1.5 }}
                        >
                            <Typography fontWeight="bold" color={mainColor}>
                                내가 추천한 목록
                            </Typography>

                            <Chip
                                size="small"
                                label={`${filteredRecommendations.length}개`}
                                sx={{
                                    backgroundColor: lightColor,
                                    color: pointColor
                                }}
                            />
                        </Stack>

                        {loadingRecommendations ? (
                            <Box sx={{ textAlign: 'center', py: 3 }}>
                                <CircularProgress size={25} sx={{ color: pointColor }} />
                            </Box>
                        ) : filteredRecommendations.length === 0 ? (
                            <Typography
                                variant="body2"
                                color="text.secondary"
                                textAlign="center"
                                sx={{ py: 3, lineHeight: 1.8 }}
                            >
                                아직 추천한 콘텐츠가 없습니다.
                            </Typography>
                        ) : (
                            <Stack spacing={1.5}>
                                {filteredRecommendations.map(item => (
                                    <Box
                                        key={item.CONTENT_ID}
                                        sx={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            gap: 1.2,
                                            minWidth: 0
                                        }}
                                    >
                                        {item.POSTER_URL ? (
                                            <Box
                                                component="img"
                                                src={item.POSTER_URL}
                                                alt={item.TITLE}
                                                sx={{
                                                    width: 48,
                                                    height: 64,
                                                    objectFit: 'cover',
                                                    borderRadius: 1,
                                                    flexShrink: 0
                                                }}
                                            />
                                        ) : (
                                            <Box
                                                sx={{
                                                    width: 48,
                                                    height: 64,
                                                    borderRadius: 1,
                                                    backgroundColor: lightColor,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    flexShrink: 0
                                                }}
                                            >
                                                {currentType === 'DRAMA' ? (
                                                    <MovieRoundedIcon />
                                                ) : currentType === 'MOVIE' ? (
                                                    <LocalMoviesRoundedIcon />
                                                ) : (
                                                    <PersonRoundedIcon />
                                                )}
                                            </Box>
                                        )}

                                        <Box sx={{ flex: 1, minWidth: 0 }}>
                                            <Typography
                                                fontWeight="bold"
                                                variant="body2"
                                                sx={{ overflowWrap: 'anywhere' }}
                                            >
                                                {item.TITLE}
                                            </Typography>

                                            <Typography
                                                variant="caption"
                                                color="text.secondary"
                                            >
                                                추천 {item.RECOMMEND_COUNT || 0}명
                                            </Typography>
                                        </Box>

                                        <IconButton
                                            size="small"
                                            onClick={() => removeRecommendation(item.CONTENT_ID)}
                                            aria-label="추천 취소"
                                        >
                                            <DeleteOutlineRoundedIcon />
                                        </IconButton>
                                    </Box>
                                ))}
                            </Stack>
                        )}
                    </Paper>

                    {/* 커뮤니티 안내 */}
                    <Box sx={{ px: 1, py: 1 }}>
                        <Typography fontWeight="bold" color={mainColor} mb={1}>
                            중드톡 커뮤니티 안내
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ lineHeight: 2 }}
                        >
                            서로 존중하며 대화해 주세요.
                            <br />
                            스포일러는 미리 알려주세요.
                            <br />
                            즐거운 팬 커뮤니티를 함께 만들어요.
                        </Typography>
                    </Box>
                </Stack>
            </Box>

            {/* 팔로워 / 팔로잉 다이얼로그 */}
            <Dialog
                open={open}
                onClose={() => setOpen(false)}
                fullWidth
            >
                <DialogTitle>{listTitle}</DialogTitle>

                <DialogContent>
                    {memberList.length === 0 ? (
                        <Typography color="text.secondary" sx={{ py: 2 }}>
                            회원이 없습니다.
                        </Typography>
                    ) : (
                        <List>
                            {memberList.map(member => (
                                <ListItem key={member.USER_ID} divider>
                                    <ListItemText
                                        primary={
                                            <Typography
                                                component={Link}
                                                to={`/users/${member.USER_ID}`}
                                                onClick={() => setOpen(false)}
                                                sx={{
                                                    color: pointColor,
                                                    textDecoration: 'none',
                                                    fontWeight: 'bold',
                                                    '&:hover': {
                                                        textDecoration: 'underline'
                                                    }
                                                }}
                                            >
                                                {member.NICKNAME}
                                            </Typography>
                                        }
                                    />
                                </ListItem>
                            ))}
                        </List>
                    )}
                </DialogContent>
            </Dialog>
        </Box>
    );
}

export default MyPage;
