
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Join from './pages/Join';
import Posts from './pages/Posts';
import PostAdd from './pages/PostAdd';
import PostDetail from './pages/PostDetail';
import PostEdit from './pages/PostEdit';
import UserProfile from './pages/UserProfile';
import MyPage from './pages/MyPage';
import Header from './components/Header';

function App() {
    return (
        <BrowserRouter>
            <Header />
            <Routes>
                <Route path="/" element={<Posts />} />
                <Route path="/login" element={<Login />} />
                <Route path="/join" element={<Join />} />
                <Route path="/posts" element={<Posts />} />
                <Route path="/posts/add" element={<PostAdd />} />
                <Route path="/posts/:postId" element={<PostDetail />} />
                <Route path="/posts/:postId/edit" element={<PostEdit />} />
                <Route path="/mypage" element={<MyPage />} />
                <Route path="/users/:userId" element={<UserProfile />} />
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </BrowserRouter>
    );
}

export default App;
