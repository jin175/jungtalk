
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
    Box, Paper, Typography, Avatar, Stack,
    Divider, CircularProgress, Button
} from '@mui/material';

import PeopleAltRoundedIcon from '@mui/icons-material/PeopleAltRounded';

const API = 'http://localhost:3000/api';

function Following() {
    const [following, setFollowing] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || 'null');

    // 로그인 토큰에서 회원 번호 확인
    const getUserId = () => {
        try {
            const payload = JSON.parse(
                atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))
            );
            return payload.userId;
        } catch {
            return user?.userId || user?.USER_ID || user?.user_id;
        }
    };

    useEffect(() => {
        let cancelled = false;

        async function loadFollowing() {
            if (!token) {
                setError('로그인이 필요합니다.');
                setLoading(false);
                return;
            }

            const userId = getUserId();

            if (!userId) {
                setError('회원 정보를 확인할 수 없습니다. 다시 로그인해 주세요.');
                setLoading(false);
                return;
            }

            try {
                const response = await fetch(
                    `${API}/follows/${userId}/following`,
                    {
                        headers: {
                            Authorization: `Bearer ${token}`
                        }
                    }
                );

                if (!response.ok) {
                    throw new Error('팔로잉 목록을 불러오지 못했습니다.');
                }

                const data = await response.json();

                if (!cancelled) {
                    setFollowing(Array.isArray(data) ? data : []);
                }
            } catch (err) {
                if (!cancelled) setError(err.message);
            } finally {
                if (!cancelled) setLoading(false);
            }
        }

        loadFollowing();

        return () => {
            cancelled = true;
        };
    }, []);

    return (
        <Box sx={{ minHeight: '100vh', backgroundColor: '#FAF8F5', p: { xs: 1, md: 3 } }}>
            <Paper
                sx={{
                    maxWidth: 900,
                    mx: 'auto',
                    p: { xs: 2, md: 3 },
                    borderRadius: 3,
                    border: '1px solid #E8DED3',
                    boxShadow: 'none'
                }}
            >
                <Stack direction="row" alignItems="center" spacing={1.5} mb={2}>
                    <PeopleAltRoundedIcon sx={{ color: '#A1846A', fontSize: 30 }} />
                    <Typography variant="h5" fontWeight="bold" color="#171717">
                        Following
                    </Typography>
                    <Typography color="#A1846A" fontWeight="bold">
                        {following.length}
                    </Typography>
                </Stack>

                <Typography color="text.secondary" variant="body2" mb={2}>
                    내가 팔로우하는 회원 목록입니다.
                </Typography>

                <Divider sx={{ borderColor: '#E8DED3' }} />

                {loading ? (
                    <Box sx={{ textAlign: 'center', py: 6 }}>
                        <CircularProgress sx={{ color: '#A1846A' }} />
                    </Box>
                ) : error ? (
                    <Typography color="error" sx={{ py: 5, textAlign: 'center' }}>
                        {error}
                    </Typography>
                ) : following.length === 0 ? (
                    <Box sx={{ textAlign: 'center', py: 7 }}>
                        <PeopleAltRoundedIcon sx={{ fontSize: 48, color: '#A1846A', mb: 1 }} />
                        <Typography color="text.secondary">
                            아직 팔로우하는 회원이 없습니다.
                        </Typography>
                        <Button
                            component={Link}
                            to="/posts"
                            sx={{ mt: 1, color: '#A1846A' }}
                        >
                            게시글 둘러보기
                        </Button>
                    </Box>
                ) : (
                    <Stack divider={<Divider sx={{ borderColor: '#E8DED3' }} />}>
                        {following.map(member => (
                            <Stack
                                key={member.USER_ID}
                                direction="row"
                                alignItems="center"
                                spacing={2}
                                sx={{ py: 2 }}
                            >
                                <Avatar sx={{ bgcolor: '#171717', color: '#FFFFFF' }}>
                                    {member.NICKNAME?.charAt(0) || 'J'}
                                </Avatar>

                                <Box sx={{ flex: 1, minWidth: 0 }}>
                                    <Typography fontWeight="bold" color="#24211E">
                                        {member.NICKNAME || '이름 없음'}
                                    </Typography>
                                </Box>

                                <Button
                                    component={Link}
                                    to={`/users/${member.USER_ID}`}
                                    variant="outlined"
                                    size="small"
                                    sx={{
                                        borderRadius: 5,
                                        borderColor: '#A1846A',
                                        color: '#A1846A'
                                    }}
                                >
                                    프로필
                                </Button>
                            </Stack>
                        ))}
                    </Stack>
                )}
            </Paper>
        </Box>
    );
}

export default Following;
