import React, { useRef, useEffect } from 'react';

export default function WeatherCanvas({ condition }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    let animationFrameId;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    // Particle setup
    const particles = [];
    const count = condition === 'Rain' || condition === 'Thunderstorm' ? 120 : condition === 'Snow' ? 80 : 30;

    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * width,
        y: Math.random() * height,
        radius: condition === 'Snow' ? Math.random() * 3 + 1 : Math.random() * 1.5 + 0.5,
        speedY: condition === 'Rain' ? Math.random() * 12 + 8 : condition === 'Snow' ? Math.random() * 1.5 + 0.5 : Math.random() * 0.3 + 0.1,
        speedX: condition === 'Rain' ? -1 : Math.random() * 0.5 - 0.25,
        opacity: Math.random() * 0.6 + 0.2
      });
    }

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      particles.forEach((p) => {
        ctx.beginPath();
        if (condition === 'Rain' || condition === 'Thunderstorm') {
          ctx.strokeStyle = `rgba(186, 230, 253, ${p.opacity})`;
          ctx.lineWidth = p.radius;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.speedX * 2, p.y + p.speedY * 1.5);
          ctx.stroke();
        } else if (condition === 'Snow') {
          ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Sunny / Ambient glow floating orbs
          ctx.fillStyle = `rgba(253, 224, 71, ${p.opacity * 0.3})`;
          ctx.arc(p.x, p.y, p.radius * 6, 0, Math.PI * 2);
          ctx.fill();
        }

        p.y += p.speedY;
        p.x += p.speedX;

        if (p.y > height) {
          p.y = -10;
          p.x = Math.random() * width;
        }
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [condition]);

  return <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-0" />;
}