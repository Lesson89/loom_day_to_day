import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  color: string;
  type: "leaf" | "circle" | "spark";
  rotation: number;
  rotationSpeed: number;
}

interface ZenParticlesProps {
  trigger: number; // Increment this to trigger a burst
  type: "complete" | "snooze";
}

export default function ZenParticles({ trigger, type }: ZenParticlesProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    if (trigger === 0) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Reset and spawn particles
    const rect = canvas.getBoundingClientRect();
    const spawnX = rect.width / 2;
    const spawnY = rect.height * 0.45; // Burst near the card center

    const colors = type === "complete" 
      ? ["#10b981", "#34d399", "#6ee7b7", "#a7f3d0", "#ffffff"] // Greens for complete
      : ["#fbbf24", "#fcd34d", "#fef3c7", "#fca5a5", "#ffffff"]; // Golds/Warm for snooze

    const particleCount = 45;
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = Math.random() * 4 + (type === "complete" ? 3 : 2);
      
      particlesRef.current.push({
        x: spawnX,
        y: spawnY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5, // slight upward float bias
        size: Math.random() * 8 + 4,
        alpha: 1,
        color: colors[Math.floor(Math.random() * colors.length)],
        type: Math.random() > 0.6 ? "leaf" : Math.random() > 0.5 ? "spark" : "circle",
        rotation: Math.random() * Math.PI * 2,
        rotationSpeed: (Math.random() - 0.5) * 0.1,
      });
    }
  }, [trigger, type]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;

    const resizeCanvas = () => {
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const particles = particlesRef.current;
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];

        // Physics
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05; // gravity
        p.vx *= 0.98; // fluid friction
        p.alpha -= 0.015; // fade out
        p.rotation += p.rotationSpeed;

        if (p.alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);

        if (p.type === "leaf") {
          // Draw a curved elegant leaf shape
          ctx.beginPath();
          ctx.moveTo(0, -p.size);
          ctx.quadraticCurveTo(p.size / 2, -p.size / 2, 0, p.size);
          ctx.quadraticCurveTo(-p.size / 2, -p.size / 2, 0, -p.size);
          ctx.fill();
        } else if (p.type === "spark") {
          // Draw a 4-point sparkle star
          ctx.beginPath();
          for (let s = 0; s < 4; s++) {
            ctx.rotate(Math.PI / 2);
            ctx.lineTo(0, -p.size);
            ctx.lineTo(p.size * 0.25, -p.size * 0.25);
          }
          ctx.closePath();
          ctx.fill();
        } else {
          // Glowy circle
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.6, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute top-0 left-0 w-full h-full pointer-events-none z-50 rounded-inherit"
    />
  );
}
