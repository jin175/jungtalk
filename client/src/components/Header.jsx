
import { AppBar, Toolbar, Typography, Button, Box } from '@mui/material';
import { Link, useNavigate } from 'react-router-dom';

function Header() {
    const navigate = useNavigate();

    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        alert('로그아웃되었습니다.');
        navigate('/login');
        window.location.reload();
    };

    return (
        <AppBar position="static" sx={{ backgroundColor: '#6657e8' }}>
            <Toolbar>
                <Typography
                    variant="h6"
                    component={Link}
                    to="/"
                    sx={{
                        color: 'white',
                        textDecoration: 'none',
                        fontWeight: 'bold',
                        flexGrow: 1
                    }}
                >
                    중드톡
                </Typography>

                <Box sx={{ display: 'flex', gap: 1 }}>
                    {token && user ? (
                        <>
                            <Button color="inherit" component={Link} to="/mypage">
                                마이페이지
                            </Button>
                            <Button color="inherit" onClick={handleLogout}>
                                로그아웃
                            </Button>
                        </>
                    ) : (
                        <>
                            <Button color="inherit" component={Link} to="/login">
                                로그인
                            </Button>
                            <Button color="inherit" component={Link} to="/join">
                                회원가입
                            </Button>
                        </>
                    )}
                </Box>
            </Toolbar>
        </AppBar>
    );
}

export default Header;
