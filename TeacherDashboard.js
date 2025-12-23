import PptUpload from './PptUpload';
import Quiz from './Quiz';

function TeacherDashboard() {
  return (
    <div>
      <h2>Teacher Dashboard</h2>
      <PptUpload />
      <Quiz isTeacher={true} />
    </div>
  );
}

export default TeacherDashboard;