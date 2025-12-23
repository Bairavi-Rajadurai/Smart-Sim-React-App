import React from 'react';
import './App.css';
import Header from './Header';
import SimViewer from './SimViewer';
import Login from './Login';

function App() {
  return (
    <div className="App">
      <Header />
      <SimViewer />
      <Login />
    </div>
  );
}

export default App;