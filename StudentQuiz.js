import React, { useState } from 'react';

const questions = [
  {
    question: 'What is the unit of electric current?',
    options: ['Ohm', 'Ampere', 'Volt', 'Watt'],
    correctIndex: 1,
  },
  {
    question: 'Which component stores electrical energy?',
    options: ['Resistor', 'Diode', 'Capacitor', 'Inductor'],
    correctIndex: 2,
  },
  {
    question: 'What does Ohm’s Law state?',
    options: ['V = IR', 'P = VI', 'I = V/R', 'R = V/I'],
    correctIndex: 0,
  },
];

const StudentQuiz = () => {
  const [selectedAnswers, setSelectedAnswers] = useState(Array(questions.length).fill(null));

  const handleOptionClick = (qIndex, optionIndex) => {
    const updatedAnswers = [...selectedAnswers];
    updatedAnswers[qIndex] = optionIndex;
    setSelectedAnswers(updatedAnswers);
  };

  return (
    <div style={{ marginTop: '20px' }}>
      <h3>🧠 Student Quiz</h3>
      {questions.map((q, qIndex) => (
        <div key={qIndex} style={{ marginBottom: '20px' }}>
          <p><strong>{qIndex + 1}. {q.question}</strong></p>
          {q.options.map((option, optionIndex) => {
            const isSelected = selectedAnswers[qIndex] === optionIndex;
            const isCorrect = q.correctIndex === optionIndex;
            const showResult = selectedAnswers[qIndex] !== null;

            let style = {
              padding: '5px 10px',
              margin: '5px',
              border: '1px solid #ccc',
              cursor: 'pointer',
              backgroundColor: isSelected ? '#e0e0e0' : '#fff',
            };

            if (showResult && isSelected) {
              style.backgroundColor = isCorrect ? '#c8e6c9' : '#ffcdd2'; // green or red
            }

            return (
              <button
                key={optionIndex}
                style={style}
                onClick={() => handleOptionClick(qIndex, optionIndex)}
              >
                {option}
              </button>
            );
          })}
          {selectedAnswers[qIndex] !== null && (
            <p>
              {selectedAnswers[qIndex] === q.correctIndex
                ? '✅ Correct!'
                : `❌ Wrong. Correct answer: ${q.options[q.correctIndex]}`}
            </p>
          )}
        </div>
      ))}
    </div>
  );
};

export default StudentQuiz;