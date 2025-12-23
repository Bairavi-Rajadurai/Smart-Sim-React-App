import React, { useState, useEffect } from 'react';

function StudyGame() {
  const [gameMode, setGameMode] = useState('menu');
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [timeLeft, setTimeLeft] = useState(60);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [gameData, setGameData] = useState(null);

  // Game data for different modes
  const quizQuestions = [
    {
      question: "What is the unit of electrical resistance?",
      options: ["Volt", "Ampere", "Ohm", "Watt"],
      correct: 2,
      explanation: "Resistance is measured in Ohms (Ω)"
    },
    {
      question: "In a series circuit, current is:",
      options: ["Same everywhere", "Different at each point", "Zero", "Infinite"],
      correct: 0,
      explanation: "In series circuits, current is the same through all components"
    },
    {
      question: "What does LED stand for?",
      options: ["Light Emitting Device", "Low Energy Diode", "Light Energy Detector", "Large Electronic Display"],
      correct: 0,
      explanation: "LED stands for Light Emitting Diode"
    },
    {
      question: "Which component stores electrical charge?",
      options: ["Resistor", "Capacitor", "Inductor", "Transistor"],
      correct: 1,
      explanation: "Capacitors store electrical charge"
    },
    {
      question: "What is the formula for power?",
      options: ["P = V × I", "P = V ÷ I", "P = I ÷ R", "P = V × R"],
      correct: 0,
      explanation: "Power = Voltage × Current"
    }
  ];

  const matchingGame = {
    components: [
      { id: 1, name: "Resistor", symbol: "R", description: "Limits current flow" },
      { id: 2, name: "Capacitor", symbol: "C", description: "Stores charge" },
      { id: 3, name: "LED", symbol: "LED", description: "Emits light" },
      { id: 4, name: "Battery", symbol: "V", description: "Provides voltage" },
      { id: 5, name: "Switch", symbol: "SW", description: "Controls circuit" }
    ],
    laws: [
      { id: 1, name: "Ohm's Law", formula: "V = I × R", description: "Relates voltage, current, resistance" },
      { id: 2, name: "Power Law", formula: "P = V × I", description: "Electrical power formula" },
      { id: 3, name: "Series Current", formula: "I_total = I1 = I2", description: "Current same in series" },
      { id: 4, name: "Parallel Voltage", formula: "V_total = V1 = V2", description: "Voltage same in parallel" }
    ]
  };

  // Timer for quiz mode
  useEffect(() => {
    let timer;
    if (gameMode === 'quiz' && timeLeft > 0 && !showResult) {
      timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
    } else if (timeLeft === 0 && gameMode === 'quiz') {
      endQuiz();
    }
    return () => clearTimeout(timer);
  }, [timeLeft, gameMode, showResult]);

  const startQuiz = () => {
    setGameMode('quiz');
    setScore(0);
    setCurrentQuestion(0);
    setTimeLeft(60);
    setSelectedAnswer(null);
    setShowResult(false);
  };

  const startMatching = () => {
    setGameMode('matching');
    setScore(0);
    setGameData({
      ...matchingGame,
      shuffledComponents: [...matchingGame.components].sort(() => Math.random() - 0.5),
      shuffledLaws: [...matchingGame.laws].sort(() => Math.random() - 0.5)
    });
  };

  const answerQuestion = (answerIndex) => {
    setSelectedAnswer(answerIndex);
    setShowResult(true);

    if (answerIndex === quizQuestions[currentQuestion].correct) {
      setScore(score + 10);
    }

    setTimeout(() => {
      if (currentQuestion < quizQuestions.length - 1) {
        setCurrentQuestion(currentQuestion + 1);
        setSelectedAnswer(null);
        setShowResult(false);
      } else {
        endQuiz();
      }
    }, 2000);
  };

  const endQuiz = () => {
    setGameMode('results');
  };

  const resetGame = () => {
    setGameMode('menu');
    setScore(0);
    setLevel(1);
    setTimeLeft(60);
    setCurrentQuestion(0);
    setSelectedAnswer(null);
    setShowResult(false);
  };

  const getGrade = (score) => {
    if (score >= 40) return { grade: 'A', color: '#28a745', message: 'Excellent! 🏆' };
    if (score >= 30) return { grade: 'B', color: '#17a2b8', message: 'Good job! 👏' };
    if (score >= 20) return { grade: 'C', color: '#ffc107', message: 'Keep studying! 📚' };
    return { grade: 'D', color: '#dc3545', message: 'Try again! 💪' };
  };

  return (
    <div style={{ textAlign: 'center', padding: '20px', maxWidth: '800px', margin: '0 auto' }}>
      <h2>🎮 SmartSim Study Games</h2>
      <p>Learn electronics through fun games!</p>

      {gameMode === 'menu' && (
        <div style={{ marginTop: '30px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', maxWidth: '600px', margin: '0 auto' }}>
            <button
              onClick={startQuiz}
              style={{
                padding: '20px',
                fontSize: '18px',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                cursor: 'pointer',
                boxShadow: '0 4px 8px rgba(0,0,0,0.1)'
              }}
            >
              🧠 Quick Quiz<br />
              <small>Test your knowledge in 60 seconds!</small>
            </button>

            <button
              onClick={startMatching}
              style={{
                padding: '20px',
                fontSize: '18px',
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                cursor: 'pointer',
                boxShadow: '0 4px 8px rgba(0,0,0,0.1)'
              }}
            >
              🔗 Component Match<br />
              <small>Match components with descriptions!</small>
            </button>
          </div>

          <div style={{ marginTop: '30px', padding: '20px', backgroundColor: '#f8f9fa', borderRadius: '10px' }}>
            <h4>📊 Your Progress</h4>
            <p>Complete games to earn points and unlock achievements!</p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: '20px', marginTop: '15px' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '24px' }}>⭐</div>
                <div>Score: {score}</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '24px' }}>🎯</div>
                <div>Level: {level}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {gameMode === 'quiz' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
            <div>⏱️ Time: {timeLeft}s</div>
            <div>📊 Score: {score}</div>
            <div>❓ Question: {currentQuestion + 1}/{quizQuestions.length}</div>
          </div>

          <div style={{ backgroundColor: '#f8f9fa', padding: '20px', borderRadius: '10px', marginBottom: '20px' }}>
            <h3>{quizQuestions[currentQuestion].question}</h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', maxWidth: '600px', margin: '0 auto' }}>
            {quizQuestions[currentQuestion].options.map((option, index) => (
              <button
                key={index}
                onClick={() => answerQuestion(index)}
                disabled={showResult}
                style={{
                  padding: '15px',
                  fontSize: '16px',
                  backgroundColor:
                    showResult
                      ? index === quizQuestions[currentQuestion].correct
                        ? '#28a745'
                        : index === selectedAnswer
                        ? '#dc3545'
                        : '#f8f9fa'
                      : '#007bff',
                  color: showResult ? 'white' : 'white',
                  border: 'none',
                  borderRadius: '8px',
                  cursor: showResult ? 'default' : 'pointer',
                  opacity: showResult ? 0.8 : 1
                }}
              >
                {option}
              </button>
            ))}
          </div>

          {showResult && (
            <div style={{
              marginTop: '20px',
              padding: '15px',
              backgroundColor: selectedAnswer === quizQuestions[currentQuestion].correct ? '#d4edda' : '#f8d7da',
              borderRadius: '8px',
              border: `2px solid ${selectedAnswer === quizQuestions[currentQuestion].correct ? '#28a745' : '#dc3545'}`
            }}>
              <h4>{selectedAnswer === quizQuestions[currentQuestion].correct ? '✅ Correct!' : '❌ Incorrect'}</h4>
              <p>{quizQuestions[currentQuestion].explanation}</p>
            </div>
          )}
        </div>
      )}

      {gameMode === 'matching' && gameData && (
        <div>
          <h3>🔗 Match Components</h3>
          <p>Click on a component and then its correct description!</p>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
            <div>
              <h4>Components:</h4>
              {gameData.shuffledComponents.map((component) => (
                <div
                  key={component.id}
                  style={{
                    padding: '10px',
                    margin: '5px 0',
                    backgroundColor: '#e9ecef',
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}
                >
                  <strong>{component.name}</strong> ({component.symbol})
                </div>
              ))}
            </div>

            <div>
              <h4>Descriptions:</h4>
              {gameData.shuffledComponents.map((component) => (
                <div
                  key={`desc-${component.id}`}
                  style={{
                    padding: '10px',
                    margin: '5px 0',
                    backgroundColor: '#d1ecf1',
                    borderRadius: '5px',
                    cursor: 'pointer'
                  }}
                >
                  {component.description}
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginTop: '30px' }}>
            <h4>📚 Electronics Laws:</h4>
            {gameData.shuffledLaws.map((law) => (
              <div
                key={law.id}
                style={{
                  padding: '15px',
                  margin: '10px 0',
                  backgroundColor: '#fff3cd',
                  borderRadius: '8px',
                  border: '2px solid #ffeaa7'
                }}
              >
                <strong>{law.name}:</strong> {law.formula}<br />
                <small>{law.description}</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {gameMode === 'results' && (
        <div style={{ marginTop: '30px' }}>
          <div style={{
            padding: '30px',
            backgroundColor: '#f8f9fa',
            borderRadius: '15px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
          }}>
            <h2>🎉 Quiz Complete!</h2>
            <div style={{
              fontSize: '48px',
              color: getGrade(score).color,
              margin: '20px 0'
            }}>
              {getGrade(score).grade}
            </div>
            <h3>{getGrade(score).message}</h3>
            <p style={{ fontSize: '24px', margin: '10px 0' }}>
              Final Score: <strong>{score}/50</strong>
            </p>
            <p>Questions Answered: {quizQuestions.length}</p>
            <p>Time Remaining: {timeLeft} seconds</p>

            {score >= 40 && (
              <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#d4edda', borderRadius: '8px' }}>
                🏆 <strong>Perfect Score!</strong> You're an electronics expert!
              </div>
            )}
          </div>

          <button
            onClick={resetGame}
            style={{
              marginTop: '20px',
              padding: '15px 30px',
              fontSize: '18px',
              backgroundColor: '#28a745',
              color: 'white',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer'
            }}
          >
            🎮 Play Again
          </button>
        </div>
      )}

      {gameMode !== 'menu' && gameMode !== 'results' && (
        <button
          onClick={resetGame}
          style={{
            marginTop: '20px',
            padding: '10px 20px',
            backgroundColor: '#6c757d',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          ← Back to Menu
        </button>
      )}
    </div>
  );
}

export default StudyGame;