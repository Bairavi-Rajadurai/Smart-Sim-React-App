import React from 'react';

const CircuitConnection = () => {
  return (
    <div style={{ textAlign: 'center', marginTop: '20px' }}>
      <h3>🔌 Circuit Connection</h3>
      <svg width="400" height="200">
        {/* Battery */}
        <rect x="20" y="80" width="40" height="40" fill="#f4b400" />
        <text x="25" y="105" fontSize="12">Battery</text>

        {/* Wire to Resistor */}
        <line x1="60" y1="100" x2="150" y2="100" stroke="black" strokeWidth="2" />

        {/* Resistor */}
        <rect x="150" y="85" width="60" height="30" fill="#4285f4" />
        <text x="155" y="105" fontSize="12" fill="white">Resistor</text>

        {/* Wire to Bulb */}
        <line x1="210" y1="100" x2="300" y2="100" stroke="black" strokeWidth="2" />

        {/* Bulb */}
        <circle cx="320" cy="100" r="20" fill="#fbbc05" />
        <text x="310" y="105" fontSize="12">Bulb</text>

        {/* Return wire */}
        <line x1="320" y1="120" x2="20" y2="120" stroke="black" strokeWidth="2" />
      </svg>
    </div>
  );
};

export default CircuitConnection;