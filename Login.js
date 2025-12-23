import React, { useState, useEffect } from 'react';
import PptSummary from './PptSummary';
import CircuitSim from './CircuitSim';
import StudentQuiz from './StudentQuiz';
import ChatBox from './ChatBox';
import StudyGame from './StudyGame';

function Login() {
  const [role, setRole] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [quizzes, setQuizzes] = useState([]);
  const [studentScore, setStudentScore] = useState(0);
  const [activeSection, setActiveSection] = useState('');
  const [uploadedPptName, setUploadedPptName] = useState('');

  useEffect(() => {
    const storedQuizzes = JSON.parse(localStorage.getItem('teacherQuizzes')) || [];
    setQuizzes(storedQuizzes);
    const pptName = localStorage.getItem('uploadedPptName');
    if (pptName) setUploadedPptName(pptName);
  }, []);

  const handleLogin = async () => {
    // Validate inputs
    if (!name.trim()) {
      setLoginError('Please enter your name');
      return;
    }

    if (!password || password.length !== 6 || !/^\d{6}$/.test(password)) {
      setLoginError('Please enter a valid 6-digit password');
      return;
    }

    setIsLoading(true);
    setLoginError('');

    try {
      const response = await fetch('http://localhost:4000/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: name.toLowerCase().replace(/\s+/g, ''), // Remove spaces and convert to lowercase
          password: password
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setRole(data.user.role);
        setIsLoggedIn(true);
        localStorage.setItem('user', JSON.stringify(data.user));
        localStorage.setItem('token', data.token);
      } else {
        setLoginError(data.error || 'Login failed');
      }
    } catch (error) {
      console.error('Login error:', error);
      setLoginError('Network error. Please check if server is running.');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordChange = (e) => {
    const value = e.target.value;
    // Only allow digits and limit to 6 characters
    if (/^\d{0,6}$/.test(value)) {
      setPassword(value);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleLogin();
    }
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setRole('');
    setName('');
    setPassword('');
    setLoginError('');
    localStorage.removeItem('user');
    localStorage.removeItem('token');
  };

  const handleScoreUpdate = (score) => {
    setStudentScore(score);
    localStorage.setItem(`${name}Score`, score);
  };

  const handlePptUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      localStorage.setItem('uploadedPptName', file.name);
      setUploadedPptName(file.name);
      alert(`PPT "${file.name}" uploaded successfully!`);
    }
  };

  return (
    <div style={{ textAlign: 'center', marginTop: '40px', padding: '20px' }}>
      {!isLoggedIn ? (
        <div style={{ maxWidth: '400px', margin: '0 auto', border: '2px solid #ddd', borderRadius: '10px', padding: '30px', backgroundColor: '#f9f9f9' }}>
          <h2 style={{ color: '#333', marginBottom: '30px' }}>🔐 SmartSimClass Login</h2>

          {loginError && (
            <div style={{ color: 'red', marginBottom: '15px', padding: '10px', backgroundColor: '#ffe6e6', borderRadius: '5px' }}>
              {loginError}
            </div>
          )}

          <div style={{ marginBottom: '20px' }}>
            <input
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyPress={handleKeyPress}
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '2px solid #ccc',
                borderRadius: '5px',
                marginBottom: '15px',
                boxSizing: 'border-box'
              }}
              disabled={isLoading}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <input
              type="password"
              placeholder="6-digit password"
              value={password}
              onChange={handlePasswordChange}
              onKeyPress={handleKeyPress}
              maxLength="6"
              style={{
                width: '100%',
                padding: '12px',
                fontSize: '16px',
                border: '2px solid #ccc',
                borderRadius: '5px',
                marginBottom: '15px',
                boxSizing: 'border-box',
                textAlign: 'center',
                fontFamily: 'monospace',
                letterSpacing: '2px'
              }}
              disabled={isLoading}
            />
            <div style={{ fontSize: '12px', color: '#666' }}>
              Enter exactly 6 digits (0-9)
            </div>
          </div>

          <button
            className="btn btn-primary"
            onClick={handleLogin}
            disabled={isLoading}
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '16px',
              backgroundColor: isLoading ? '#ccc' : '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: isLoading ? 'not-allowed' : 'pointer'
            }}
          >
            {isLoading ? '🔄 Logging in...' : '🚀 Login'}
          </button>

          <div style={{ marginTop: '20px', fontSize: '14px', color: '#666' }}>
            <strong>Demo Accounts:</strong><br />
            Teacher: Name: "teacher", Password: "123456"<br />
            Student: Name: "student", Password: "654321"
          </div>
        </div>
      ) : (
        <>
          <h3>Welcome, {role === 'teacher' ? 'Teacher' : 'Student'}!</h3>

          {/* 🔘 Student Buttons */}
          {role === 'student' && (
            <>
              <button className="btn btn-info" onClick={() => setActiveSection('summary')}>📂 Upload & Summarize PPT</button><br /><br />
              <button className="btn btn-warning" onClick={() => setActiveSection('quiz')}>📝 Take Quiz</button><br /><br />
              <button className="btn btn-success" onClick={() => setActiveSection('circuit')}>🔌 Circuit Simulation</button><br /><br />
              <button className="btn btn-primary" onClick={() => setActiveSection('chat')}>💬 Chatbot</button><br /><br />
              <button className="btn btn-danger" onClick={() => setActiveSection('game')}>🎮 Play Game</button><br /><br />
            </>
          )}

          {/* 🔘 Teacher Buttons */}
          {role === 'teacher' && (
            <>
              <button className="btn btn-primary" onClick={() => setActiveSection('upload')}>📂 Upload PPT</button><br /><br />
              <button className="btn btn-success" onClick={() => setActiveSection('createQuiz')}>📝 Create Quiz</button><br /><br />
              <button className="btn btn-info" onClick={() => setActiveSection('scores')}>📊 View Student Scores</button><br /><br />
            </>
          )}

          {/* 🔍 Section Display */}
          {role === 'student' && activeSection === 'summary' && (
            <>
              <h4>📂 Teacher Uploaded PPT</h4>
              <p>{uploadedPptName ? `File: ${uploadedPptName}` : 'No PPT uploaded yet.'}</p>
              <PptSummary />
            </>
          )}
          {role === 'student' && activeSection === 'quiz' && (
            <StudentQuiz quizzes={quizzes} onScoreUpdate={handleScoreUpdate} />
          )}
          {role === 'student' && activeSection === 'circuit' && (
            <div>
              <h4>🔌 Breadboard CAD Simulator</h4>
              <p>Select a component and click on the canvas to place it.</p>
              <CircuitSim />
            </div>
          )}
          {role === 'student' && activeSection === 'chat' && <ChatBox user={name} />}
          {role === 'student' && activeSection === 'game' && (
            <div>
              <StudyGame />
            </div>
          )}

          {role === 'teacher' && activeSection === 'upload' && (
            <div>
              <h4>📂 Upload PPT</h4>
              <input type="file" onChange={handlePptUpload} />
              {uploadedPptName && <p>Last uploaded: {uploadedPptName}</p>}
            </div>
          )}
          {role === 'teacher' && activeSection === 'createQuiz' && (
            <div>
              <p>Quiz creation form goes here.</p>
              {/* You can paste your quiz creation form here */}
            </div>
          )}
          {role === 'teacher' && activeSection === 'scores' && (
            <div>
              <h4>📊 Student Scores</h4>
              <table style={{ margin: '0 auto', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ border: '1px solid black', padding: '8px' }}>Name</th>
                    <th style={{ border: '1px solid black', padding: '8px' }}>Score</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ border: '1px solid black', padding: '8px' }}>Bairavi</td>
                    <td style={{ border: '1px solid black', padding: '8px' }}>
                      {localStorage.getItem('bairaviScore') || '10'}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ border: '1px solid black', padding: '8px' }}>Sudharshana</td>
                    <td style={{ border: '1px solid black', padding: '8px' }}>
                      {localStorage.getItem('sudharshanaScore') || '10'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}

          {/* Logout Button */}
          <br /><br />
          <button
            className="btn btn-danger"
            onClick={handleLogout}
            style={{
              padding: '10px 20px',
              fontSize: '16px',
              backgroundColor: '#dc3545',
              color: 'white',
              border: 'none',
              borderRadius: '5px',
              cursor: 'pointer'
            }}
          >
            🚪 Logout
          </button>
        </>
      )}
    </div>
  );
}

export default Login;
