import React, { useState } from 'react';
import PptUpload from './PptUpload';

function TeacherLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [quizList, setQuizList] = useState([]);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctIndex, setCorrectIndex] = useState(0);

  const handleLogin = () => {
    if (username === 'teacher' && password === '1234') {
      setIsLoggedIn(true);
    } else {
      alert('Invalid credentials');
    }
  };

  const handleQuizSubmit = () => {
    const newQuiz = {
      question,
      options,
      correctIndex
    };
    setQuizList([...quizList, newQuiz]);
    setQuestion('');
    setOptions(['', '', '', '']);
    setCorrectIndex(0);
    alert('Quiz added!');
  };

  return (
    <div style={{ textAlign: 'center', marginTop: '40px' }}>
      {!isLoggedIn ? (
        <>
          <h2>Teacher Login</h2>
          <input
            type="text"
            placeholder="Username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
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
          <h3>Welcome, Teacher!</h3>
          <p>You are now logged in to SmartSimClass.</p>

          <div style={{ marginTop: '30px' }}>
            <h4>📂 Upload PPT</h4>
            <PptUpload />
          </div>

          <div style={{ marginTop: '30px' }}>
            <h4>📝 Create Quiz</h4>
            <input
              type="text"
              placeholder="Enter question"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
            /><br /><br />
            {options.map((opt, index) => (
              <div key={index}>
                <input
                  type="text"
                  placeholder={`Option ${index + 1}`}
                  value={opt}
                  onChange={(e) => {
                    const newOptions = [...options];
                    newOptions[index] = e.target.value;
                    setOptions(newOptions);
                  }}
                />
              </div>
            ))}
            <br />
            <label>
              Correct Option Index (0–3): 
              <input
                type="number"
                min="0"
                max="3"
                value={correctIndex}
                onChange={(e) => setCorrectIndex(Number(e.target.value))}
              />
            </label>
            <br /><br />
            <button onClick={handleQuizSubmit}>Add Quiz</button>

            <div style={{ marginTop: '20px' }}>
              <h5>📋 Quiz List</h5>
              <ul>
                {quizList.map((q, i) => (
                  <li key={i}>
                    {q.question} — Correct: {q.options[q.correctIndex]}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default TeacherLogin;