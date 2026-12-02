// Copia los archivos WASM de MediaPipe a public/ para servirlos desde el mismo dominio.
import { cpSync, mkdirSync } from "fs";
mkdirSync("public/mediapipe/wasm", { recursive: true });
cpSync("node_modules/@mediapipe/tasks-vision/wasm", "public/mediapipe/wasm", { recursive: true });
console.log("MediaPipe WASM copiado a public/mediapipe/wasm");
