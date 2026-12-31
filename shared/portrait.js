/* 사람 그림: 추리 게임들이 함께 써요. face(spec) → 100×100 가슴 위 그림, body(spec) → 100×210 서 있는 그림 (둘 다 svg 조각) */
(function () {
"use strict";
const SK = { a: "#f0c9a2", b: "#e2ae82", c: "#d29a6c" }, INK = "#2a211c";
const line = (d, w = 2, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const HAIR = {
  short: h => [``, `<path d="M29 42C26 18 42 11 52 12C66 12 75 22 71 43C68 34 64 30 58 29C48 32 38 29 34 32C31 35 30 38 29 42Z" fill="${h}"/>`],
  slick: h => [``, `<path d="M29 41C27 19 40 12 51 12C64 12 74 20 71 41C69 32 66 27 60 24C50 21 38 23 33 30C31 33 30 37 29 41Z" fill="${h}"/>${line("M36 21C44 16 56 16 64 21", 1.4, "#ffffff44")}`],
  bald: h => [``, `<path d="M29 46C27 40 28 34 31 32C31 38 31 42 32 47ZM71 46C73 40 72 34 69 32C69 38 69 42 68 47Z" fill="${h}"/>`],
  bob: h => [`<path d="M25 64C20 30 30 12 50 11C70 12 80 30 75 64C70 68 64 66 62 60H38C36 66 30 68 25 64Z" fill="${h}"/>`, `<path d="M29 44C28 24 40 15 51 15C64 15 73 24 71 44C64 34 52 31 45 31C38 32 32 36 29 44Z" fill="${h}"/>`],
  bun: h => [`<circle cx="50" cy="12" r="11" fill="${h}"/><path d="M27 48C24 24 36 13 50 13C64 13 76 24 73 48Z" fill="${h}"/>`, `<path d="M29 43C29 24 40 17 50 17C60 17 71 24 71 43C66 32 60 26 50 24C40 26 34 32 29 43Z" fill="${h}"/>`],
  long: h => [`<path d="M23 88C18 40 26 11 50 11C74 11 82 40 77 88Z" fill="${h}"/>`, `<path d="M29 46C28 24 40 15 50 15C62 15 73 24 71 46C68 34 60 28 50 20C42 28 33 32 29 46Z" fill="${h}"/>`],
  curly: h => [``, `<g fill="${h}"><circle cx="33" cy="27" r="9"/><circle cx="43" cy="19" r="10"/><circle cx="56" cy="18" r="10"/><circle cx="67" cy="26" r="9"/><circle cx="30" cy="37" r="5"/><circle cx="70" cy="37" r="5"/></g>`],
  kid: h => [``, `<path d="M29 44C26 18 40 11 51 11C65 11 75 20 71 44V34H29Z" fill="${h}"/>`],
};
const TOP = {
  suit: c => `<path d="M8 100C10 82 24 75 40 72L50 84L60 72C76 75 90 82 92 100Z" fill="${c}"/><path d="M40 72L50 92L60 72L56 70H44Z" fill="#f4efe4"/><path d="M47 80h6l2 16-5 4-5-4z" fill="#8a2f2a"/>${line("M40 72L46 90L38 86ZM60 72L54 90L62 86Z", 1.4, "#0004")}`,
  coat: c => `<path d="M6 100C8 80 24 74 38 71C44 78 56 78 62 71C76 74 92 80 94 100Z" fill="${c}"/><path d="M36 71C40 82 60 82 64 71L68 76C62 90 38 90 32 76Z" fill="#0003"/>${line("M50 84V100", 1.6, "#0005")}`,
  fur: c => `<path d="M8 100C10 84 24 76 38 73H62C76 76 90 84 92 100Z" fill="${c}"/><g fill="#d9c6a8"><circle cx="27" cy="82" r="10"/><circle cx="37" cy="89" r="10"/><circle cx="50" cy="92" r="10"/><circle cx="63" cy="89" r="10"/><circle cx="73" cy="82" r="10"/></g>`,
  white: () => `<path d="M10 100C12 82 26 76 40 73H60C74 76 88 82 90 100Z" fill="#f4f1ea"/>${line("M50 78V100", 1.4, "#9a9486")}<circle cx="45" cy="86" r="1.8" fill="#9a7a34"/><circle cx="45" cy="95" r="1.8" fill="#9a7a34"/><path d="M42 73L50 80L58 73L55 70H45Z" fill="#2c2f38"/>`,
  robe: c => `<path d="M6 100C8 80 24 74 40 71L50 88L60 71C76 74 92 80 94 100Z" fill="${c}"/><path d="M40 71L56 100M60 71L46 98" stroke="#f4efe4" stroke-width="5" fill="none"/>`,
  sweater: c => `<path d="M10 100C12 82 26 76 40 73H60C74 76 88 82 90 100Z" fill="${c}"/><path d="M38 72H62L60 80H40Z" fill="#0003"/>`,
  shirt: c => `<path d="M10 100C12 82 26 76 40 73H60C74 76 88 82 90 100Z" fill="${c}"/><path d="M41 72L50 82L59 72L62 78L52 88H48L38 78Z" fill="#fff8"/>`,
};
const HAT = {
  crown: `<path d="M30 24L28 4L40 14L50 1L60 14L72 4L70 24Z" fill="#f0c04a" stroke="#8d6414" stroke-width="1.5"/>`,
  tiara: `<path d="M33 21C40 12 60 12 67 21L64 25C56 19 44 19 36 25Z" fill="#f0c04a"/><circle cx="50" cy="12" r="4" fill="#d6455a"/>`,
  gat: `<ellipse cx="50" cy="25" rx="38" ry="6" fill="#1d1b1e"/><path d="M34 24L37 3H63L66 24Z" fill="#1d1b1e"/>`,
  fedora: `<ellipse cx="50" cy="24" rx="33" ry="6" fill="#4d4238"/><path d="M31 23C32 6 42 5 50 9C58 5 68 6 69 23Z" fill="#4d4238"/><path d="M31 18H69V23H31Z" fill="#2a211c"/>`,
  lady: `<ellipse cx="50" cy="20" rx="32" ry="8" fill="#6d3450"/><path d="M33 18C34 4 66 4 67 18Z" fill="#6d3450"/><circle cx="67" cy="14" r="6" fill="#e6c0cf"/>`,
  cap: `<path d="M28 27C28 8 72 8 72 27Z" fill="#33485c"/><path d="M26 26H76C82 28 82 32 76 32C62 28 42 28 28 31Z" fill="#22303d"/>`,
  beret: `<path d="M26 24C22 8 74 2 76 20C76 27 36 30 26 24Z" fill="#a33b33"/><path d="M52 8V3" stroke="#a33b33" stroke-width="3"/>`,
  beanie: `<path d="M27 30C26 6 74 6 73 30Z" fill="#c4632e"/><path d="M26 25H74V33H26Z" fill="#9b4a1f"/>`,
};
function face(o) {
  const s = SK[o.skin || "a"], h = o.hair || "#2b2320", [back, front] = HAIR[o.cut || "short"](h), dead = o.dead, old = o.old;
  const eye = dead ? line("M37 45l6 5M43 45l-6 5M57 45l6 5M63 45l-6 5", 2) : `<ellipse cx="40.5" cy="47" rx="2.4" ry="3" fill="${INK}"/><ellipse cx="59.5" cy="47" rx="2.4" ry="3" fill="${INK}"/>`;
  const mouth = { smile: "M42 62C46 67 54 67 58 62", flat: "M43 63H57", sad: "M43 65C47 61 53 61 57 65", o: "M50 60a3.5 3.5 0 1 0 .1 0" }[o.mouth || "flat"];
  return `${back}${TOP[o.top || "suit"](o.color || "#4b5663")}<path d="M42 64H58V74C56 80 44 80 42 74Z" fill="${s}"/><path d="M42 68C46 73 54 73 58 68V71C54 76 46 76 42 71Z" fill="#0002"/>
    <circle cx="28.500" cy="48" r="5" fill="${s}"/><circle cx="71.500" cy="48" r="5" fill="${s}"/><path d="M29 40C29 22 71 22 71 40V50C71 64 60 73 50 73C40 73 29 64 29 50Z" fill="${s}"/>${o.round ? `<path d="M29 46C27 66 38 75 50 75C62 75 73 66 71 46Z" fill="${s}"/>` : ""}
    ${front}${eye}${line(o.brow === "angry" ? "M35 38L45 41M65 38L55 41" : o.brow === "worry" ? "M35 41L45 38M65 41L55 38" : "M35.500 40C38 38 42 38 45 39.500M64.500 40C62 38 58 38 55 39.500", 2.2, old ? "#8b8580" : h === "#d9d4cc" ? "#a39c92" : h)}
    ${line("M50 48C49 52 48 54 50 56", 1.6, "#0005")}${line(mouth, 2.2, o.lip ? "#b3303c" : "#7b4436")}
    ${old ? line("M34 54C36 57 37 58 39 58M66 54C64 57 63 58 61 58M42 33H58", 1.2, "#0003") : ""}
    ${o.stache ? `<path d="M50 57C46 55 40 57 37 62C42 62 47 62 50 60C53 62 58 62 63 62C60 57 54 55 50 57Z" fill="${h}"/>` : ""}${o.beard ? `<path d="M31 52C32 70 40 78 50 78C60 78 68 70 69 52C66 62 60 60 50 60C40 60 34 62 31 52ZM44 65H56V67H44Z" fill="${h}"/>` : ""}
    ${o.glasses ? `<g fill="#ffffff30" stroke="${INK}" stroke-width="2"><circle cx="40.500" cy="47" r="7.500"/><circle cx="59.500" cy="47" r="7.500"/></g>${line("M48 46H52M33 46L28 44M67 46L72 44", 2)}` : ""}
    ${o.mole ? `<circle cx="61" cy="59" r="1.700" fill="#4b2b20"/>` : ""}${o.scar ? line("M62 36L67 46", 1.8, "#a0503f") : ""}${o.hat ? HAT[o.hat] : ""}${o.extra || ""}`;
}
const LEG = { suit: "#2c323a", coat: "", fur: "", white: "#23262d", robe: "", sweater: "#3a4350", shirt: "#4a4038" };
function body(o) {
  const c = o.top === "white" ? "#f4f1ea" : o.color || "#4b5663", pants = LEG[o.top || "suit"];
  return `<ellipse cx="50" cy="206" rx="30" ry="5" fill="#0003"/>${pants && !o.skirt ? `<path d="M30 148H70L68 202H54L50 164L46 202H32Z" fill="${pants}"/><path d="M30 201h17v6H27zM53 201h17l3 6H53z" fill="#17130f"/>` : `<path d="M38 190h8v15h-9zM54 190h8l1 15h-9z" fill="#17130f"/><path d="M24 120H76L84 196C64 202 36 202 16 196Z" fill="${o.skirt || c}"/>`}<path d="M8 99C10 120 16 140 14 152H24L26 124L27 154H73L74 124L76 152H86C84 140 90 120 92 99Z" fill="${c}"/><circle cx="19" cy="155" r="6" fill="${SK[o.skin || "a"]}"/><circle cx="81" cy="155" r="6" fill="${SK[o.skin || "a"]}"/>${face(o)}`;
}
window.Portrait = { face, body, line };
})();
