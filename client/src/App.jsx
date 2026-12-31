import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import Login from './pages/Login';
import Join from './pages/Join';
import Posts from './pages/Posts';
import PostAdd from './pages/PostAdd';
import PostDetail from './pages/PostDetail';
import PostEdit from './pages/PostEdit';
import UserProfile from './pages/UserProfile';
import MyPage from './pages/MyPage';
import History from './pages/History';

import Header from './components/Header';
import MainLayout from './components/MainLayout';
import Following from './pages/Following';

function App() {
    return (
        <BrowserRouter>
            <Header />

            <Routes>
                {/* 홈 화면: 기존 Posts 자체 사이드바 사용 */}
                <Route path="/" element={<Posts />} />
                <Route path="/posts" element={<Posts />} />

                {/* 로그인 / 회원가입: 기존 화면 유지 */}
                <Route path="/login" element={<Login />} />
                <Route path="/join" element={<Join />} />

                {/* 마이페이지: 기존 화면 유지 */}
                <Route path="/mypage" element={<MyPage />} />

                <Route
                    path="/following"
                    element={<MainLayout><Following /></MainLayout>}
                />

                {/* 공통 사이드바 적용 페이지 */}
                <Route
                    path="/posts/add"
                    element={
                        <MainLayout>
                            <PostAdd />
                        </MainLayout>
                    }
                />

                <Route
                    path="/posts/:postId"
                    element={
                        <MainLayout>
                            <PostDetail />
                        </MainLayout>
                    }
                />

                <Route
                    path="/posts/:postId/edit"
                    element={
                        <MainLayout>
                            <PostEdit />
                        </MainLayout>
                    }
                />

                <Route
                    path="/users/:userId"
                    element={
                        <MainLayout>
                            <UserProfile />
                        </MainLayout>
                    }
                />

                <Route
                    path="/history"
                    element={
                        <MainLayout>
                            <History />
                        </MainLayout>
                    }
                />

                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;