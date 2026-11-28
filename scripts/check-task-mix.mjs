// Draws thousands of task lists for made-up players and prints where the tasks come from, to check the
// ratios in shared/taskMix.js. Nothing is saved. Run: node scripts/check-task-mix.mjs
import { drawTaskForTesting } from "../server/tasks.js";
import { districtOfPlace, TASK_TEMPLATES } from "../shared/places.js";

const N = 3000;
const players = [
  { name: "new (Japanese learner, First Week active)", target: "ja", level: 1, tutorial: { done: true }, firstWeek: { status: "active" } },
  { name: "English learner, settled, L1", target: "en", level: 1, tutorial: { done: true }, firstWeek: { status: "done" } },
  { name: "Japanese learner, First Week paused, L1", target: "ja", level: 1, tutorial: { done: true }, firstWeek: { status: "paused" } },
  { name: "Japanese learner, settled, L3", target: "ja", level: 3, unlockedLevel: 3, tutorial: { done: true }, firstWeek: { status: "done" } },
  { name: "Korean learner, settled, L3", target: "ko", level: 3, unlockedLevel: 3, tutorial: { done: true }, firstWeek: { status: "done" } },
  { name: "Japanese learner, L3, picked K-pop", target: "ja", level: 3, unlockedLevel: 3, interests: ["kpop"], tutorial: { done: true }, firstWeek: { status: "done" } },
];
for (const p of players) {
  const count = {}, exploreLists = { 0: 0, 1: 0, more: 0 };
  for (let i = 0; i < N; i++) {
    const list = [];
    for (let k = 0; k < 3; k++) { const t = drawTaskForTesting({ id: `test-${i}`, history: [], ...p }, list); if (t) list.push(t); }
    for (const t of list) count[districtOfPlace(t.scene)] = (count[districtOfPlace(t.scene)] || 0) + 1;
    const ex = list.filter(t => t.why?.bucket === "explore").length;
    exploreLists[ex > 1 ? "more" : ex]++;
  }
  const total = Object.values(count).reduce((a, b) => a + b, 0);
  console.log(`${p.name}: ${Object.entries(count).map(([d, k]) => `${d} ${Math.round((k / total) * 100)}%`).join(" · ")} | lists with explore tasks: 0→${exploreLists[0]} 1→${exploreLists[1]} 2+→${exploreLists.more}`);
}
process.exit(0);
