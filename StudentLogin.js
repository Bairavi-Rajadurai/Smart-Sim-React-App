import React, { useState } from 'react';
import PptUpload from './PptUpload';

function StudentLogin() {
  const [rollNumber, setRollNumber] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  const handleLogin = () => {
    if (rollNumber === '2025CSE001' && password === 'student123') {
      setIsLoggedIn(true);
    } else {
      alert('Invalid credentials');
    }
  };

  return (
    <div style={{ textAlign: 'center', marginTop: '40px' }}>
      {!isLoggedIn ? (
        <>
          <h2>Student Login</h2>
          <input
            type="text"
            placeholder="Roll Number"
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
          /><br /><br />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          /><br /><br />
          <button onClick={handleLogin}>Login</button>
        </>
      ) : (
        <>
          <h3>Welcome, Student!</h3>
          <p>You are now logged in to SmartSimClass.</p>
          <PptUpload />
        </>
      )}
    </div>
  );
}

export default StudentLogin;