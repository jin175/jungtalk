
import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
    Box, Paper, Typography, Button,
    CircularProgress, Divider
} from '@mui/material';

function UserProfile() {
    const { userId } = useParams();

    const [profile, setProfile] = useState(null);
    const [posts, setPosts] = useState([]);
    const [followInfo, setFollowInfo] = useState({
        followerCount: 0,
        followingCount: 0,
        isFollowing: false
    });
    const [loading, setLoading] = useState(true);

    const token = localStorage.getItem('token');
    const loginUser = JSON.parse(localStorage.getItem('user') || 'null');

    useEffect(() => {
        loadProfile();
    }, [userId]);

    const loadProfile = async () => {
        try {
            const response = await fetch(
                `http://localhost:3000/api/users/${userId}/profile`
            );
            const data = await response.json();

            if (!response.ok) {
                alert(data.message || '프로필 조회 실패');
                return;
            }

            setProfile(data.user);
            setPosts(data.posts);

            const followResponse = await fetch(
                `http://localhost:3000/api/follows/${userId}`,
                {
                    headers: token
                        ? { Authorization: `Bearer ${token}` }
                        : {}
                }
            );

            const followData = await followResponse.json();
            setFollowInfo(followData);

        } catch (error) {
            console.error(error);
            alert('서버 연결에 실패했습니다.');
        } finally {
            setLoading(false);
        }
    };

    const handleFollow = async () => {
        if (!token) {
            alert('로그인이 필요합니다.');
            return;
        }

        try {
            const response = await fetch(
                `http://localhost:3000/api/follows/${userId}`,
                {
                    method: 'POST',
                    headers: {
                        Authorization: `Bearer ${token}`
                    }
                }
            );

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || '팔로우 처리 실패');
                return;
            }

            setFollowInfo(prev => ({
                ...prev,
                isFollowing: data.isFollowing,
                followerCount: data.followerCount
            }));

        } catch (error) {
            console.error(error);
            alert('팔로우 처리 중 오류가 발생했습니다.');
        }
    };

    if (loading) {
        return <CircularProgress />;
    }

    if (!profile) {
        return <Typography>사용자를 찾을 수 없습니다.</Typography>;
    }

    const isMine = loginUser &&
        Number(loginUser.userId) === Number(userId);

    return (
        <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
            <Button component={Link} to="/" sx={{ mb: 2 }}>
                ← 목록으로
            </Button>

            <Paper sx={{ p: 3, mb: 3 }}>
                <Typography variant="h5" fontWeight="bold" mb={2}>
                    {profile.NICKNAME}
                </Typography>

                <Box sx={{ display: 'flex', gap: 3, mb: 2 }}>
                    <Typography>
                        팔로워 {followInfo.followerCount || 0}
                    </Typography>
                    <Typography>
                        팔로잉 {followInfo.followingCount || 0}
                    </Typography>
                </Box>

                {!isMine && (
                    <Button
                        variant="contained"
                        onClick={handleFollow}
                    >
                        {followInfo.isFollowing ? '언팔로우' : '팔로우'}
                    </Button>
                )}
            </Paper>

            <Typography variant="h6" fontWeight="bold" mb={2}>
                게시글
            </Typography>

            {posts.length === 0 ? (
                <Typography color="text.secondary">
                    작성한 게시글이 없습니다.
                </Typography>
            ) : (
                posts.map(post => (
                    <Paper
                        key={post.POST_ID}
                        sx={{ p: 2, mb: 2 }}
                    >
                        <Typography color="text.secondary" variant="body2">
                            {post.CATEGORY_NAME}
                        </Typography>

                        <Typography
                            component={Link}
                            to={`/posts/${post.POST_ID}`}
                            sx={{
                                color: 'inherit',
                                textDecoration: 'none',
                                fontWeight: 'bold',
                                display: 'block',
                                mt: 1
                            }}
                        >
                            {post.TITLE}
                        </Typography>

                        <Typography
                            variant="caption"
                            color="text.secondary"
                        >
                            {post.CREATED_AT}
                        </Typography>
                    </Paper>
                ))
            )}
        </Box>
    );
}

export default UserProfile;
