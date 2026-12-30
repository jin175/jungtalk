import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Box, Paper, TextField, Button, Typography, Alert
} from '@mui/material';

function Join() {
  const navigate = useNavigate();

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [message, setMessage] = useState('');

  const handleJoin = async (e) => {
    e.preventDefault();

    if (password.length < 4) {
      setMessage('비밀번호는 4자 이상 입력해 주세요.');
      return;
    }

    try {
      const response = await fetch('http://localhost:3000/api/users/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId, password, nickname })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      alert('회원가입 성공!');
      navigate('/login');

    } catch (error) {
      setMessage('서버에 연결할 수 없습니다.');
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center', bgcolor: '#f5f5fa' }}>
      <Paper sx={{ width: 360, p: 4, borderRadius: 3 }}>
        <Typography variant="h4" fontWeight="bold" textAlign="center" mb={1}>
          중드톡
        </Typography>
        <Typography textAlign="center" color="text.secondary" mb={3}>
          회원가입
        </Typography>

        <Box component="form" onSubmit={handleJoin}>
          <TextField fullWidth label="아이디" margin="normal" value={loginId} onChange={(e) => setLoginId(e.target.value)} required />
          <TextField fullWidth label="비밀번호 (4자 이상)" type="password" margin="normal" value={password} onChange={(e) => setPassword(e.target.value)} required />
          <TextField fullWidth label="닉네임" margin="normal" value={nickname} onChange={(e) => setNickname(e.target.value)} required />

          {message && <Alert severity="error" sx={{ mt: 2 }}>{message}</Alert>}

          <Button type="submit" fullWidth variant="contained" sx={{ mt: 3, py: 1.3 }}>
            회원가입
          </Button>
        </Box>

        <Typography textAlign="center" mt={3}>
          이미 계정이 있나요? <Link to="/login">로그인</Link>
        </Typography>
      </Paper>
    </Box>
  );
}

export default Join;