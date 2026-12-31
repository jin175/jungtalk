
import { useEffect, useRef, useState } from 'react';
import { useParams, Link } from 'react-router-dom';

import {
    Box, Paper, Typography, Button,
    CircularProgress, Avatar, Stack
} from '@mui/material';

import CameraAltRoundedIcon from '@mui/icons-material/CameraAltRounded';

const API = 'http://localhost:3000/api';

function UserProfile() {
    const { userId } = useParams();
    const fileInputRef = useRef(null);

    const [profile, setProfile] = useState(null);
    const [posts, setPosts] = useState([]);
    const [followInfo, setFollowInfo] = useState({
        followerCount: 0,
        followingCount: 0,
        isFollowing: false
    });

    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);

    const token = localStorage.getItem('token');
    const loginUser = JSON.parse(localStorage.getItem('user') || 'null');

    const isMine = loginUser &&
        Number(loginUser.userId) === Number(userId);

    useEffect(() => {
        loadProfile();
    }, [userId]);

    // 프로필 조회
    const loadProfile = async () => {
        setLoading(true);

        try {
            const response = await fetch(`${API}/users/${userId}/profile`);
            const data = await response.json();

            if (!response.ok) {
                alert(data.message || '프로필 조회 실패');
                return;
            }

            setProfile(data.user);
            setPosts(data.posts || []);

            const followResponse = await fetch(
                `${API}/follows/${userId}`,
                {
                    headers: token
                        ? { Authorization: `Bearer ${token}` }
                        : {}
                }
            );

            const followData = await followResponse.json();

            if (followResponse.ok) {
                setFollowInfo(followData);
            }

        } catch (error) {
            console.error(error);
            alert('서버 연결에 실패했습니다.');
        } finally {
            setLoading(false);
        }
    };

    // 프로필 이미지 업로드
    const handleImageChange = async (e) => {
        const file = e.target.files[0];

        if (!file) return;

        if (!file.type.startsWith('image/')) {
            alert('이미지 파일만 등록할 수 있습니다.');
            e.target.value = '';
            return;
        }

        if (file.size > 10 * 1024 * 1024) {
            alert('이미지는 10MB 이하만 등록할 수 있습니다.');
            e.target.value = '';
            return;
        }

        setUploading(true);

        try {
            // 1. Cloudinary 업로드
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

            // 2. 업로드한 이미지 주소를 DB에 저장
            const saveResponse = await fetch(`${API}/users/profile/image`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    imageUrl: uploadData.imageUrl
                })
            });

            const saveData = await saveResponse.json();

            if (!saveResponse.ok) {
                throw new Error(saveData.message || '프로필 이미지 저장 실패');
            }

            // 3. 화면에 새 이미지 반영
            setProfile(prev => ({
                ...prev,
                PROFILE_IMAGE: uploadData.imageUrl
            }));

            // 로그인 정보에도 반영
            const updatedUser = {
                ...loginUser,
                PROFILE_IMAGE: uploadData.imageUrl
            };

            localStorage.setItem('user', JSON.stringify(updatedUser));

            alert('프로필 사진이 변경되었습니다.');

        } catch (error) {
            console.error(error);
            alert(error.message || '프로필 이미지 등록에 실패했습니다.');
        } finally {
            setUploading(false);
            e.target.value = '';
        }
    };

    // 팔로우 / 취소
    const handleFollow = async () => {
        if (!token) {
            alert('로그인이 필요합니다.');
            return;
        }

        try {
            const response = await fetch(`${API}/follows/${userId}`, {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const data = await response.json();

            if (!response.ok) {
                alert(data.message || '팔로우 처리 실패');
                return;
            }

            setFollowInfo(prev => ({
                ...prev,
                isFollowing: data.isFollowing,
                followerCount: prev.followerCount +
                    (data.isFollowing ? 1 : -1)
            }));

        } catch (error) {
            console.error(error);
            alert('팔로우 처리 중 오류가 발생했습니다.');
        }
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', p: 5 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (!profile) {
        return <Typography>사용자를 찾을 수 없습니다.</Typography>;
    }

    return (
        <Box sx={{
            maxWidth: 900,
            mx: 'auto',
            p: { xs: 1.5, md: 3 }
        }}>
            <Button component={Link} to="/" sx={{ mb: 2, color: '#555' }}>
                ← 목록으로
            </Button>

            <Paper
                elevation={0}
                sx={{
                    overflow: 'hidden',
                    border: '1px solid #E8DED3',
                    borderRadius: 3,
                    mb: 3
                }}
            >
                {/* 프로필 배경 */}
                <Box sx={{
                    height: { xs: 150, md: 210 },
                    background: 'linear-gradient(135deg, #E9DED1, #F7F2EC)'
                }} />

                {/* 프로필 이미지와 버튼 */}
                <Box sx={{
                    px: { xs: 2, md: 3 },
                    pb: 3
                }}>
                    <Stack
                        direction="row"
                        alignItems="flex-end"
                        justifyContent="space-between"
                        sx={{ mt: -7 }}
                    >
                        <Avatar
                            src={profile.PROFILE_IMAGE || ''}
                            alt={profile.NICKNAME}
                            sx={{
                                width: 120,
                                height: 120,
                                border: '5px solid white',
                                bgcolor: '#D9C9B8',
                                color: '#806B58',
                                fontSize: 42
                            }}
                        >
                            {profile.NICKNAME?.charAt(0)}
                        </Avatar>

                        {isMine ? (
                            <>
                                <input
                                    type="file"
                                    accept="image/*"
                                    hidden
                                    ref={fileInputRef}
                                    onChange={handleImageChange}
                                />

                                <Button
                                    variant="outlined"
                                    startIcon={<CameraAltRoundedIcon />}
                                    disabled={uploading}
                                    onClick={() => fileInputRef.current?.click()}
                                    sx={{
                                        borderRadius: 5,
                                        color: '#6D5542',
                                        borderColor: '#BBA58F',
                                        fontWeight: 'bold',
                                        mb: 1,
                                        '&:hover': {
                                            borderColor: '#806B58',
                                            bgcolor: '#FAF7F3'
                                        }
                                    }}
                                >
                                    {uploading
                                        ? '업로드 중...'
                                        : profile.PROFILE_IMAGE
                                            ? '사진 변경'
                                            : '프로필 사진 등록'}
                                </Button>
                            </>
                        ) : (
                            <Button
                                variant="contained"
                                onClick={handleFollow}
                                sx={{
                                    borderRadius: 5,
                                    bgcolor: followInfo.isFollowing
                                        ? '#F1EAE2'
                                        : '#171717',
                                    color: followInfo.isFollowing
                                        ? '#554536'
                                        : 'white',
                                    mb: 1,
                                    '&:hover': {
                                        bgcolor: '#806B58'
                                    }
                                }}
                            >
                                {followInfo.isFollowing ? '팔로우 취소' : '팔로우'}
                            </Button>
                        )}
                    </Stack>

                    {/* 닉네임 */}
                    <Box sx={{ mt: 2 }}>
                        <Typography variant="h5" fontWeight="bold">
                            {profile.NICKNAME}
                        </Typography>

                        <Typography color="text.secondary" variant="body2">
                            @{profile.USER_ID}
                        </Typography>
                    </Box>

                    {/* 팔로워 / 팔로잉 */}
                    <Stack direction="row" spacing={3} sx={{ mt: 2 }}>
                        <Typography>
                            <b>{followInfo.followingCount || 0}</b>
                            <Box component="span" color="text.secondary" sx={{ ml: 0.5 }}>
                                팔로잉
                            </Box>
                        </Typography>

                        <Typography>
                            <b>{followInfo.followerCount || 0}</b>
                            <Box component="span" color="text.secondary" sx={{ ml: 0.5 }}>
                                팔로워
                            </Box>
                        </Typography>
                    </Stack>
                </Box>
            </Paper>

            {/* 게시글 */}
            <Typography variant="h6" fontWeight="bold" mb={2}>
                게시글
            </Typography>

            {posts.length === 0 ? (
                <Paper
                    elevation={0}
                    sx={{
                        p: 4,
                        textAlign: 'center',
                        border: '1px solid #E8DED3',
                        borderRadius: 3
                    }}
                >
                    <Typography color="text.secondary">
                        작성한 게시글이 없습니다.
                    </Typography>
                </Paper>
            ) : (
                posts.map(post => (
                    <Paper
                        key={post.POST_ID}
                        elevation={0}
                        sx={{
                            p: 2.5,
                            mb: 2,
                            border: '1px solid #E8DED3',
                            borderRadius: 3
                        }}
                    >
                        <Typography color="text.secondary" variant="body2">
                            {post.CATEGORY_NAME}
                        </Typography>

                        <Typography
                            component={Link}
                            to={`/posts/${post.POST_ID}`}
                            sx={{
                                color: '#222',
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
