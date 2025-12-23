function StudentScores() {
  const mockScores = [
    { name: 'Bairavi', roll: '2025CSE001', score: 4 },
    { name: 'Sudharshana', roll: '2025CSE002', score: 5 },
  ];

  return (
    <div style={{ marginTop: '20px' }}>
      <h4>Student Quiz Scores</h4>
      <table border="1" style={{ margin: 'auto' }}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Roll No</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          {mockScores.map((s, i) => (
            <tr key={i}>
              <td>{s.name}</td>
              <td>{s.roll}</td>
              <td>{s.score}/5</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default StudentScores;