import PptSummary from './PptSummary';
import Quiz from './Quiz';
import GameZone from './GameZone';

function StudentDashboard() {
  return (
    <div>
      <h2>Student Dashboard</h2>
      <PptSummary />
      <Quiz />
      <GameZone />
    </div>
  );
}

export default StudentDashboard;