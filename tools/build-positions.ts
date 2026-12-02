// Genera public/demo/positions.json desde detections.json (+ marks.json si existe).
// Uso: npx tsx tools/build-positions.ts [--auto]   (--auto rehace el marcado automático)
import { readFileSync, writeFileSync, existsSync } from "fs";
import { autoAssign, buildPositions, maxSimultaneous } from "../lib/positions";
import type { Detections, Marks } from "../lib/types";

const dir = "public/demo";
const det = JSON.parse(readFileSync(`${dir}/detections.json`, "utf8")) as Detections;
const useAuto = process.argv.includes("--auto") || !existsSync(`${dir}/marks.json`);
const marks: Marks = useAuto ? autoAssign(det) : JSON.parse(readFileSync(`${dir}/marks.json`, "utf8"));
if (useAuto) writeFileSync(`${dir}/marks.json`, JSON.stringify(marks, null, 1));
const pos = buildPositions(det, marks);
writeFileSync(`${dir}/positions.json`, JSON.stringify(pos));
const visible = pos.frames.filter((f) => f.length).length;
console.log(`puestos: ${pos.slots} · máx. a la vez: ${maxSimultaneous(pos)} · cuadros con caras: ${visible}/${pos.frameCount}`);
