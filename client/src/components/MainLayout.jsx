
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
    Box, Button, Typography, Divider, Avatar,
    Stack, Paper, TextField, CircularProgress
} from '@mui/material';

import HomeRoundedIcon from '@mui/icons-material/HomeRounded';
import PersonRoundedIcon from '@mui/icons-material/PersonRounded';
import EditRoundedIcon from '@mui/icons-material/EditRounded';
import SearchRoundedIcon from '@mui/icons-material/SearchRounded';
import MovieRoundedIcon from '@mui/icons-material/MovieRounded';
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';
import LocalMoviesRoundedIcon from '@mui/icons-material/LocalMoviesRounded';
import TrendingUpRoundedIcon from '@mui/icons-material/TrendingUpRounded';
import HistoryRoundedIcon from '@mui/icons-material/History';

const API = 'http://localhost:3000/api';

const mainColor = '#171717';
const backgroundColor = '#FAF8F5';
const whiteColor = '#FFFFFF';
const lightColor = '#F1EAE2';
const borderColor = '#E8DED3';
const textColor = '#24211E';
const pointColor = '#A1846A';
const iconColor = '#A1846A';

function RecommendationRanking({ title, icon, items, loading }) {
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
                <Typography variant="body2" color="text.secondary">
                    아직 추천된 콘텐츠가 없습니다.
                </Typography>
            ) : (
                <Stack divider={<Divider sx={{ borderColor }} />}>
                    {items.map((item, index) => (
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
                                    color: index < 3 ? pointColor : '#999',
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
                                    sx={{ overflowWrap: 'anywhere', lineHeight: 1.5 }}
                                >
                                    {item.TITLE}
                                </Typography>

                                <Typography
                                    variant="caption"
                                    sx={{ color: pointColor, fontWeight: 600 }}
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

function MainLayout({ children }) {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    const [keyword, setKeyword] = useState('');
    const [posts, setPosts] = useState([]);

    const [dramas, setDramas] = useState([]);
    const [movies, setMovies] = useState([]);
    const [actors, setActors] = useState([]);
    const [loadingRecommendations, setLoadingRecommendations] = useState(true);

    useEffect(() => {
        let cancelled = false;

        async function loadSidebarData() {
            try {
                const [postResponse, dramaResponse, movieResponse, actorResponse] =
                    await Promise.all([
                        fetch(`${API}/posts`),
                        fetch(`${API}/recommendations?type=DRAMA`),
                        fetch(`${API}/recommendations?type=MOVIE`),
                        fetch(`${API}/recommendations?type=ACTOR`)
                    ]);

                const [postData, dramaData, movieData, actorData] =
                    await Promise.all([
                        postResponse.ok ? postResponse.json() : [],
                        dramaResponse.ok ? dramaResponse.json() : [],
                        movieResponse.ok ? movieResponse.json() : [],
                        actorResponse.ok ? actorResponse.json() : []
                    ]);

                if (cancelled) return;

                setPosts(Array.isArray(postData) ? postData : []);

                const topTen = data => (
                    Array.isArray(data) ? data : []
                )
                    .filter(item => Number(item.RECOMMEND_COUNT) > 0)
                    .sort((a, b) => {
                        const countDiff =
                            Number(b.RECOMMEND_COUNT) - Number(a.RECOMMEND_COUNT);

                        return countDiff ||
                            Number(a.CONTENT_ID) - Number(b.CONTENT_ID);
                    })
                    .slice(0, 10);

                setDramas(topTen(dramaData));
                setMovies(topTen(movieData));
                setActors(topTen(actorData));

            } catch (error) {
                console.error('사이드바 정보 조회 실패:', error);
            } finally {
                if (!cancelled) {
                    setLoadingRecommendations(false);
                }
            }
        }

        loadSidebarData();

        return () => {
            cancelled = true;
        };
    }, []);

    const buttonStyle = {
        color: mainColor,
        borderRadius: 3,
        justifyContent: 'flex-start',
        py: 1.3,
        px: 1.5,
        fontSize: 15,
        fontWeight: 600,
        '& .MuiSvgIcon-root': { color: iconColor },
        '&:hover': { backgroundColor: lightColor }
    };

    const recentPosts = posts
        .filter(post => {
            const search = keyword.trim().toLowerCase();

            return (
                (post.TITLE || '').toLowerCase().includes(search) ||
                (post.NICKNAME || '').toLowerCase().includes(search)
            );
        })
        .slice(0, 5);

    return (
        <Box
            sx={{
                backgroundColor,
                minHeight: '100vh',
                py: { xs: 2, md: 3 },
                px: { xs: 1, md: 2, lg: 2 },
                '& .MuiSvgIcon-root': { color: iconColor }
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
                {/* 왼쪽 사이드바 */}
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
                                sx={{
                                    width: 46,
                                    height: 46,
                                    bgcolor: mainColor,
                                    color: whiteColor,
                                    fontWeight: 'bold'
                                }}
                            >
                                {user?.nickname ? user.nickname.charAt(0) : 'J'}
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
                        <Button component={Link} to="/posts" startIcon={<HomeRoundedIcon />} sx={buttonStyle}>
                            Home
                        </Button>

                        <Button component={Link} to={token ? '/mypage' : '/login'} startIcon={<PersonRoundedIcon />} sx={buttonStyle}>
                            Profile
                        </Button>

                        <Button component={Link} to={token ? '/mypage' : '/login'} startIcon={<PeopleAltRoundedIcon />} sx={buttonStyle}>
                            Following
                        </Button>

                        <Button component={Link} to={token ? '/mypage' : '/login'} startIcon={<NotificationsNoneRoundedIcon />} sx={buttonStyle}>
                            Notifications
                        </Button>

                        <Button component={Link} to={token ? '/history' : '/login'} startIcon={<HistoryRoundedIcon />} sx={buttonStyle}>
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
                            '& .MuiSvgIcon-root': { color: whiteColor },
                            '&:hover': {
                                backgroundColor: '#333',
                                boxShadow: 'none'
                            }
                        }}
                    >
                        글쓰기
                    </Button>
                </Stack>

                {/* 가운데 페이지 내용 */}
                <Box sx={{ minWidth: 0 }}>
                    {children}
                </Box>

                {/* 오른쪽 사이드바 */}
                <Stack
                    spacing={2}
                    sx={{
                        display: { xs: 'none', lg: 'flex' },
                        position: 'sticky',
                        top: 24,
                        minWidth: 0
                    }}
                >
                    <TextField
                        fullWidth
                        size="small"
                        placeholder="최근 게시글 검색"
                        value={keyword}
                        onChange={e => setKeyword(e.target.value)}
                        slotProps={{
                            input: {
                                startAdornment: (
                                    <SearchRoundedIcon sx={{ color: pointColor, mr: 1 }} />
                                )
                            }
                        }}
                        sx={{
                            '& .MuiOutlinedInput-root': {
                                borderRadius: 5,
                                backgroundColor: whiteColor,
                                '& fieldset': { borderColor },
                                '&:hover fieldset': { borderColor: pointColor },
                                '&.Mui-focused fieldset': { borderColor: pointColor }
                            }
                        }}
                    />

                    <RecommendationRanking
                        title="추천 드라마 TOP 10"
                        icon={<MovieRoundedIcon sx={{ verticalAlign: 'middle', mr: 1 }} />}
                        items={dramas}
                        loading={loadingRecommendations}
                    />

                    <RecommendationRanking
                        title="추천 영화 TOP 10"
                        icon={<LocalMoviesRoundedIcon sx={{ verticalAlign: 'middle', mr: 1 }} />}
                        items={movies}
                        loading={loadingRecommendations}
                    />

                    <RecommendationRanking
                        title="배우 랭킹 TOP 10"
                        icon={<TrendingUpRoundedIcon sx={{ verticalAlign: 'middle', mr: 1 }} />}
                        items={actors}
                        loading={loadingRecommendations}
                    />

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

                        {recentPosts.length === 0 ? (
                            <Typography variant="body2" color="text.secondary">
                                게시글이 없습니다.
                            </Typography>
                        ) : (
                            recentPosts.map(post => (
                                <Box
                                    key={post.POST_ID}
                                    component={Link}
                                    to={`/posts/${post.POST_ID}`}
                                    sx={{
                                        display: 'block',
                                        py: 1,
                                        textDecoration: 'none',
                                        color: textColor,
                                        borderBottom: `1px solid ${borderColor}`,
                                        '&:last-child': { borderBottom: 'none' },
                                        '&:hover': { backgroundColor: lightColor }
                                    }}
                                >
                                    <Typography variant="body2" fontWeight="bold" noWrap>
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
                            ))
                        )}
                    </Paper>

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
        </Box>
    );
}

export default MainLayout;
