import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Box, Paper, TextField, Button, Typography, Alert
} from '@mui/material';

function Login() {
  const navigate = useNavigate();

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();

    try {
      const response = await fetch('http://localhost:3000/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId, password })
      });

      const data = await response.json();

      if (!response.ok) {
        setMessage(data.message);
        return;
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));

      navigate('/');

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
          로그인
        </Typography>

        <Box component="form" onSubmit={handleLogin}>
          <TextField fullWidth label="아이디" margin="normal" value={loginId} onChange={(e) => setLoginId(e.target.value)} required />
          <TextField fullWidth label="비밀번호" type="password" margin="normal" value={password} onChange={(e) => setPassword(e.target.value)} required />

          {message && <Alert severity="error" sx={{ mt: 2 }}>{message}</Alert>}

          <Button type="submit" fullWidth variant="contained" sx={{ mt: 3, py: 1.3 }}>
            로그인
          </Button>
        </Box>

        <Typography textAlign="center" mt={3}>
          계정이 없나요? <Link to="/join">회원가입</Link>
        </Typography>
      </Paper>
    </Box>
  );
}

export default Login;