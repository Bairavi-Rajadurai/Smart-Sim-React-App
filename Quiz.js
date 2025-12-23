function Quiz({ isTeacher }) {
  return (
    <div>
      <h3>{isTeacher ? "Create Quiz" : "Take Quiz"}</h3>
      {isTeacher ? <button>Create New Question</button> : <button>Start Quiz</button>}
    </div>
  );
}

export default Quiz;