import {
    AppBar, Toolbar, Typography, Button, Box, Container
} from '@mui/material';
import { Link, useNavigate, useLocation } from 'react-router-dom';

function Header() {
    const navigate = useNavigate();
    const location = useLocation();

    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    // 중드톡 공통 색상
    const mainColor = '#171717';
    const hoverColor = '#303030';
    const pointColor = '#765486';
    const lightColor = '#F0E9F3';
    const borderColor = '#E8E8E8';

    // 상단 메인 메뉴
    const menus = [
        { name: '홈', category: '' },
        { name: '드라마', category: '드라마' },
        { name: '영화', category: '영화' },
        { name: '배우', category: '배우' },
        { name: '자유게시판', category: '자유' }
    ];

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        alert('로그아웃되었습니다.');
        navigate('/login');
        window.location.reload();
    };

    return (
        <AppBar
            position="static"
            elevation={0}
            sx={{
                backgroundColor: mainColor,
                color: '#FFFFFF',
                borderBottom: `1px solid ${borderColor}`
            }}
        >
            <Container maxWidth="xl">
                <Toolbar
                    disableGutters
                    sx={{
                        minHeight: 76,
                        display: 'flex',
                        flexWrap: 'wrap',
                        justifyContent: 'space-between',
                        gap: 2
                    }}
                >
                    {/* 로고 */}
                    <Box
                        component={Link}
                        to="/posts"
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1,
                            textDecoration: 'none',
                            color: '#FFFFFF'
                        }}
                    >
                        <Typography fontSize={36}>
                            🐼
                        </Typography>

                        <Box>
                            <Typography
                                variant="h5"
                                fontWeight="bold"
                            >
                                중드톡{' '}
                                <Box
                                    component="span"
                                    sx={{ color: '#C8A9D3' }}
                                >
                                    ♥
                                </Box>
                            </Typography>

                            <Typography
                                variant="caption"
                                sx={{ color: '#BDBDBD' }}
                            >
                                중국 드라마·영화 팬 커뮤니티
                            </Typography>
                        </Box>
                    </Box>

                    {/* 메인 메뉴 */}
                    <Box
                        sx={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: 1
                        }}
                    >
                        {menus.map(menu => {
                            const active =
                                location.pathname === '/posts' &&
                                (new URLSearchParams(location.search)
                                    .get('category') || '') === menu.category;

                            return (
                                <Button
                                    key={menu.name}
                                    component={Link}
                                    to={
                                        menu.category
                                            ? `/posts?category=${menu.category}`
                                            : '/posts'
                                    }
                                    variant={active ? 'contained' : 'text'}
                                    sx={{
                                        borderRadius: 20,
                                        px: 2,
                                        color: active
                                            ? mainColor
                                            : '#FFFFFF',
                                        backgroundColor: active
                                            ? '#FFFFFF'
                                            : 'transparent',
                                        fontWeight: 'bold',
                                        boxShadow: 'none',
                                        '&:hover': {
                                            backgroundColor: active
                                                ? lightColor
                                                : hoverColor,
                                            color: active
                                                ? pointColor
                                                : '#FFFFFF',
                                            boxShadow: 'none'
                                        }
                                    }}
                                >
                                    {menu.name}
                                </Button>
                            );
                        })}
                    </Box>

                    {/* 회원 메뉴 */}
                    <Box sx={{ display: 'flex', gap: 1 }}>
                        {token && user ? (
                            <>
                                <Button
                                    component={Link}
                                    to="/mypage"
                                    sx={{
                                        color: '#FFFFFF',
                                        fontWeight: 'bold',
                                        '&:hover': {
                                            color: '#C8A9D3',
                                            backgroundColor: hoverColor
                                        }
                                    }}
                                >
                                    {user.nickname || '마이페이지'}
                                </Button>

                                <Button
                                    onClick={handleLogout}
                                    sx={{
                                        color: '#FFFFFF',
                                        '&:hover': {
                                            color: '#C8A9D3',
                                            backgroundColor: hoverColor
                                        }
                                    }}
                                >
                                    로그아웃
                                </Button>
                            </>
                        ) : (
                            <>
                                <Button
                                    component={Link}
                                    to="/login"
                                    sx={{
                                        color: '#FFFFFF',
                                        '&:hover': {
                                            color: '#C8A9D3',
                                            backgroundColor: hoverColor
                                        }
                                    }}
                                >
                                    로그인
                                </Button>

                                <Button
                                    component={Link}
                                    to="/join"
                                    variant="contained"
                                    sx={{
                                        backgroundColor: '#FFFFFF',
                                        color: mainColor,
                                        borderRadius: 20,
                                        boxShadow: 'none',
                                        '&:hover': {
                                            backgroundColor: lightColor,
                                            color: pointColor,
                                            boxShadow: 'none'
                                        }
                                    }}
                                >
                                    회원가입
                                </Button>
                            </>
                        )}
                    </Box>
                </Toolbar>
            </Container>
        </AppBar>
    );
}

export default Header;