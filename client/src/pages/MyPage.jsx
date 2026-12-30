
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
    Box, Paper, Typography, Button, Tabs, Tab,
    Divider, Dialog, DialogTitle, DialogContent,
    List, ListItem, ListItemText
} from '@mui/material';

function MyPage() {
    const navigate = useNavigate();

    const user = JSON.parse(localStorage.getItem('user') || 'null');
    const token = localStorage.getItem('token');

    const [posts, setPosts] = useState([]);
    const [reposts, setReposts] = useState([]);
    const [followInfo, setFollowInfo] = useState({
        followerCount: 0,
        followingCount: 0
    });

    const [tab, setTab] = useState(0);
    const [open, setOpen] = useState(false);
    const [listTitle, setListTitle] = useState('');
    const [memberList, setMemberList] = useState([]);

    useEffect(() => {
        if (!token || !user) {
            navigate('/login');
            return;
        }

        loadData();
    }, []);

    const loadData = async () => {
        try {
            const headers = {
                Authorization: `Bearer ${token}`
            };

            const [postRes, repostRes, followRes] = await Promise.all([
                fetch('http://localhost:3000/api/users/my-posts', { headers }),
                fetch('http://localhost:3000/api/users/my-reposts', { headers }),
                fetch(`http://localhost:3000/api/follows/${user.userId}`)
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

    // 팔로워 / 팔로잉 목록 조회
    const openFollowList = async (type) => {
        try {
            const url = type === 'followers' ? 'followers' : 'following';

            const response = await fetch(
                `http://localhost:3000/api/follows/${user.userId}/${url}`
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

    return (
        <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
            <Button onClick={() => navigate('/')}>← 홈으로</Button>

            <Paper sx={{ p: 3, mt: 2 }}>
                <Typography variant="h5" fontWeight="bold">
                    {user?.nickname} 님의 마이페이지
                </Typography>

                <Typography color="text.secondary" sx={{ mt: 2 }}>
                    게시글 {posts.length} · 리포스트 {reposts.length}
                </Typography>

                <Box sx={{ display: 'flex', gap: 2, mt: 2 }}>
                    <Button onClick={() => openFollowList('followers')}>
                        팔로워 {followInfo.followerCount || 0}
                    </Button>

                    <Button onClick={() => openFollowList('following')}>
                        팔로잉 {followInfo.followingCount || 0}
                    </Button>
                </Box>
            </Paper>

            <Paper sx={{ mt: 2 }}>
                <Tabs value={tab} onChange={(e, value) => setTab(value)}>
                    <Tab label="내 게시글" />
                    <Tab label="리포스트" />
                </Tabs>

                <Divider />

                {currentList.length === 0 ? (
                    <Typography
                        sx={{ p: 4 }}
                        textAlign="center"
                        color="text.secondary"
                    >
                        게시글이 없습니다.
                    </Typography>
                ) : (
                    currentList.map(post => (
                        <Box
                            key={post.POST_ID}
                            sx={{ p: 2, borderBottom: '1px solid #eee' }}
                        >
                            <Typography color="text.secondary" variant="body2">
                                {post.CATEGORY_NAME}
                            </Typography>

                            <Typography
                                component={Link}
                                to={`/posts/${post.POST_ID}`}
                                sx={{
                                    display: 'block',
                                    color: 'inherit',
                                    textDecoration: 'none',
                                    fontWeight: 'bold',
                                    mt: 1
                                }}
                            >
                                {post.TITLE}
                            </Typography>

                            <Typography
                                variant="body2"
                                color="text.secondary"
                                sx={{ mt: 1 }}
                            >
                                {post.NICKNAME}
                            </Typography>
                        </Box>
                    ))
                )}
            </Paper>

            <Dialog open={open} onClose={() => setOpen(false)} fullWidth>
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
                                                    color: '#6657e8',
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
