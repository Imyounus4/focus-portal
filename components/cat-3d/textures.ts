import { CanvasTexture, SRGBColorSpace } from "three";

const SIZE = 128;

function draw(paint: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d");
  if (context) paint(context);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A soft round glow. */
export const glowTexture = () =>
  draw((context) => {
    const half = SIZE / 2;
    const glow = context.createRadialGradient(half, half, 0, half, half, half);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(0.35, "rgba(255,255,255,.38)");
    glow.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = glow;
    context.fillRect(0, 0, SIZE, SIZE);
  });

export const sparkleTexture = () =>
  draw((context) => {
    const half = SIZE / 2;
    context.translate(half, half);
    context.fillStyle = "#fff";
    context.beginPath();
    context.moveTo(0, -half);
    for (const [x, y] of [
      [half, 0],
      [0, half],
      [-half, 0],
      [0, -half],
    ]) {
      context.quadraticCurveTo(0, 0, x, y);
    }
    context.fill();
  });

export const letterTexture = () =>
  draw((context) => {
    context.fillStyle = "#fff";
    context.font = `800 ${SIZE * 0.95}px ui-rounded, system-ui, sans-serif`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText("z", SIZE / 2, SIZE * 0.44);
  });

/** Dusk or daytime sky, with hills. */
export function skyTexture(colors: {
  top: string;
  bottom: string;
  hills: string;
  sun: string;
  isNight: boolean;
}) {
  return draw((context) => {
    const sky = context.createLinearGradient(0, 0, 0, SIZE);
    sky.addColorStop(0, colors.top);
    sky.addColorStop(1, colors.bottom);
    context.fillStyle = sky;
    context.fillRect(0, 0, SIZE, SIZE);
    context.fillStyle = colors.sun;
    for (const [radius, opacity] of [
      [22, 0.2],
      [11, 1],
    ]) {
      context.globalAlpha = opacity;
      context.beginPath();
      context.arc(92, 34, radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    context.fillStyle = colors.hills;
    context.beginPath();
    context.moveTo(0, 98);
    context.bezierCurveTo(24, 82, 44, 104, 68, 90);
    context.bezierCurveTo(90, 78, 110, 94, SIZE, 86);
    context.lineTo(SIZE, SIZE);
    context.lineTo(0, SIZE);
    context.fill();
    if (!colors.isNight) return;
    context.fillStyle = "#ffd98a";
    for (const [x, y] of [
      [14, 104],
      [27, 110],
      [72, 102],
      [86, 110],
      [106, 100],
    ]) {
      context.fillRect(x, y, 5, 6);
    }
  });
}
