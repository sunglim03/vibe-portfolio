// 원래 프로젝트 파일에서 데모 데이터를 가져와 포트폴리오를 만든다.
// 실행: 포트폴리오 폴더에서  node src/build.js
const fs = require("fs"), path = require("path"), vm = require("vm");
const root = path.join(__dirname, "..", ".."), out = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const run = (code, pick) => { const c = { window: { PLACES: { food: [] } } }; vm.createContext(c); return vm.runInContext(code + "\n;" + pick, c); };
const json = v => JSON.stringify(v).replace(/</g, "\\u003c");
const cup = "자기소개로컬llm/소개팅 어플/소개팅매칭/";

const foods = run(read("교통대 가이드 앱/data/restaurants.js"), "window.RESTAURANTS")
  .map(r => [r.name, r.food, r.menu, r.count, r.daehakro === "O" ? 1 : 0, r.address]);
const tips = run(read("교통대 가이드 앱/data/tips.js"), "window.TIPS").map(t => [t.name, t.topic, t.core, t.place, t.count]);
const map = run(read("팀프로젝트-캠퍼스라이프/data/foodmap.js"), "window.FOODMAP").places
  .map(p => [p.name, p.type, p.zone, p.solo === "O" ? 1 : 0, p.price || 0, p.kind, +p.lat.toFixed(5), +p.lng.toFixed(5)]);
const questions = run(read("밸런스게임/index.html").match(/const QUESTIONS = \[[\s\S]*?\n  \];/)[0], "QUESTIONS").map(q => [q[1], q[3]]);

// 소개팅 매칭: 점수 계산 코드를 원본 그대로 잘라 온다
const app = read(cup + "index.html");
const cut = (a, b) => {
  const i = app.indexOf(a), j = app.indexOf(b, i);
  if (i < 0 || j < 0) throw Error("원본에서 찾지 못함: " + a);
  return app.slice(i, j);
};
const ex = run(read(cup + "extras.js"), "({BALANCE,VALUES,ANSWERS})");
const sim = run(read(cup + "embeddings.js"), "INTEREST_SIM"), sim2 = {};
for (const a in sim) for (const b in sim[a]) if (sim[a][b] >= 0.2) (sim2[a] ??= {})[b] = sim[a][b];
const cupid = "const Cupid=(()=>{\nconst PROFILES=" + json(run(read(cup + "profiles.js"), "PROFILES")) +
  ",IDEALS=" + json(run(read(cup + "ideals.js"), "IDEALS")) + ",INTEREST_SIM=" + json(sim2) +
  ",BALANCE=" + json(ex.BALANCE) + ",VALUES=" + json(ex.VALUES) + ",ANSWERS=" + json(ex.ANSWERS) + ";\n" +
  cut("const RULES =", "function idealText") + cut("function recommend(me)", "// =====") +
  cut("const DEFAULT_ME =", "// =====") + "return{PROFILES,recommend,firstPlaceSentence,DEFAULT_ME};})();";

// 제출한 글 파일: 로그인 없이 볼 수 있게 내용을 페이지에 담는다 (엑셀 원본과 내부 접속 주소는 제외)
const textsIn = dir => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? textsIn(dir + "/" + e.name) : e.name.endsWith(".txt") ? [dir + "/" + e.name] : []);
const textOf = f => read(f).replace(/^﻿/, "").replace(/\r/g, "").replace(/^https?:\/\/\d+\.\d+\.\d+\.\d+.*\n+/gm, "").trim();
const week1 = "1주차/" + fs.readdirSync(path.join(root, "1주차")).find(n => n.includes("_최성림_"));
const docs = {
  week1: textsIn(week1).map(f => [f.slice(week1.length + 1), textOf(f)]),
  week2: ["최성림_맛집_설명서.txt", "최성림_생활꿀팁_설명서.txt"].map(n => [n, textOf("교통대 가이드 앱/새 폴더/" + n)]),
  llm: [["로컬 LLM 활용.txt", textOf("자기소개로컬llm/로컬 LLM 활용.txt")]],
};

const data = "const DOCS=" + json(docs) + ";\nconst FOODS=" + json(foods) + ",TIPS=" + json(tips) + ",MAP=" + json(map) + ",QUESTIONS=" + json(questions) + ";\n" + cupid;
const page = fs.readFileSync(path.join(__dirname, "template.html"), "utf8").replace("/*__DATA__*/", () => data);
fs.writeFileSync(path.join(__dirname, "page.html"), page); // claude.ai 게시용
fs.mkdirSync(path.join(out, "balance-game"), { recursive: true }); // 밸런스 게임 완성본
fs.copyFileSync(path.join(root, "밸런스게임/index.html"), path.join(out, "balance-game/index.html"));
const k = page.indexOf("</style>") + 8;
fs.writeFileSync(path.join(out, "index.html"), // 더블클릭·GitHub Pages용
  `<!doctype html>\n<html lang="ko">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<style>body{margin:0}[hidden]{display:none!important}</style>\n${page.slice(0, k)}\n</head>\n<body>${page.slice(k)}\n</body>\n</html>\n`);
console.log({ 맛집: foods.length, 꿀팁: tips.length, 지도: map.length, 질문: questions.length, KB: Math.round(Buffer.byteLength(page) / 1024) });
