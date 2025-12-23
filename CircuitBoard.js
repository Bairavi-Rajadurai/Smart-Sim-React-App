import React, { useRef, useEffect } from 'react';

function CircuitBoard() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    // Draw battery
    ctx.fillStyle = 'gray';
    ctx.fillRect(50, 100, 40, 80);
    ctx.fillText('Battery 🔋', 45, 95);

    // Draw wire
    ctx.beginPath();
    ctx.moveTo(90, 140);
    ctx.lineTo(200, 140);
    ctx.stroke();

    // Draw LED
    ctx.fillStyle = 'red';
    ctx.beginPath();
    ctx.arc(220, 140, 10, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillText('LED 💡', 210, 125);
  }, []);

  return (
    <div style={{ textAlign: 'center', marginTop: '30px' }}>
      <h3>Circuit Simulation</h3>
      <canvas ref={canvasRef} width={400} height={300} style={{ border: '1px solid black' }} />
    </div>
  );
}

export default CircuitBoard;