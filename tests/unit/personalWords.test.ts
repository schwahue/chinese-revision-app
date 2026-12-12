import { test } from "node:test";
import assert from "node:assert/strict";
import { catalogueMatches, linkCustom, saveCustom, searchCatalogue, validCustom } from "../../src/word-bank/personalWords.ts";
import { advance, eligiblePersonalWords, fresh, nextPersonal, removePersonal, rollover, start } from "../../src/review/review.ts";
import { bank, examples } from "../../src/vocabulary.ts";

test("pinyin search spans levels, tones and spacing while catalogue senses stay distinct", () => {
  assert.ok(searchCatalogue("XUÉ XÍ").includes("学习"));
  assert.ok(searchCatalogue("xue2xi2").includes("学习"));
  assert.ok(searchCatalogue("xuexi").includes("学习"));
  assert.ok(!searchCatalogue("lu").includes("绿茶"));
  assert.ok(searchCatalogue("lü").includes("绿茶"));
  for (const id of Object.keys(bank).filter(id => bank[id].hanzi === "还" || id === "还")) {
    assert.ok(catalogueMatches({ hanzi: "还", pinyin: bank[id].pinyin }).includes(id));
  }
  assert.ok(!validCustom({ hanzi: "<b>", pinyin: "kā" }));
});

test("only existing personal custom words can be edited, preserving their schedule", () => {
  const s = fresh();
  const entry = { hanzi: "咖啡因", pinyin: "kāfēiyīn" };
  const id = "custom-caffeine";
  s.myWords = [id];
  assert.equal(saveCustom(s, entry, id), false);
  s.custom[id] = entry;
  start(s, nextPersonal(s)!, null, true);
  advance(s);
  assert.ok(saveCustom(s, { ...entry, pinyin: "kā fēi yīn" }, id));
  assert.equal(s.history[id].visits, 1);
  assert.equal(nextPersonal(s), undefined);
  s.extraHSK = true;
  rollover(s, s.history[id].due);
  assert.equal(s.extraHSK, false);
  assert.equal(nextPersonal(s), id);
  start(s, id, null, true);
  removePersonal(s, id);
  assert.equal(s.prompt, null);
  assert.equal(saveCustom(s, entry, id), false);
  assert.deepEqual(s.myWords, []);
});

test("linking a custom word merges credits, visits and schedule exactly once", () => {
  const s = fresh();
  const from = "custom-study", to = "学习";
  s.custom[from] = { hanzi: "学习", pinyin: "xuéxiā" };
  s.myWords = [from, to];
  s.credited = [from, "我", to];
  s.history[from] = { visits: 3, last: s.day, due: "2030-01-01", step: 2 };
  const lastExample = examples(to)[1];
  s.history[to] = { visits: 2, last: s.day, due: "2030-01-02", step: 3, lastExample };
  start(s, from, null, true);
  assert.ok(linkCustom(s, from, to));
  assert.deepEqual(s.myWords, [to]);
  assert.deepEqual(s.credited, [to, "我"]);
  assert.deepEqual(s.history, { [to]: { visits: 5, last: s.day, due: "2030-01-01", step: 2, lastExample } });
  assert.equal(s.prompt, null);
  assert.deepEqual(s.custom, {});
  assert.equal(linkCustom(s, from, to), false);
  assert.equal(nextPersonal(s), undefined);
});

test("personal review includes only new or due members without today's credit", () => {
  const s = fresh();
  s.day = "2026-11-28";
  s.myWords = ["我", "书", "借", "学习"];
  s.credited = ["学习"];
  const visit = { last: "2026-11-25", due: s.day, step: 1, visits: 1 };
  s.history = { 书: visit, 借: { ...visit, due: "2026-11-29" }, 北京: visit };
  assert.deepEqual(eligiblePersonalWords(s), ["我", "书"]);
  assert.equal(nextPersonal(s), "书");
});

test("editing visible text invalidates only the affected custom prompt", () => {
  const s = fresh();
  const id = "custom-coffee";
  const original = { hanzi: "咖啡因", pinyin: "kāfēiyīn" };
  s.custom = { [id]: original, "custom-other": { hanzi: "鱼", pinyin: "yú" } };
  s.myWords = [id, "custom-other"];
  start(s, id, null, true);
  s.prompt!.looked = true;
  const first = { ...s.prompt! };
  assert.ok(saveCustom(s, original, id));
  assert.ok(!saveCustom(s, s.custom["custom-other"], id));
  assert.ok(saveCustom(s, { hanzi: "鱼", pinyin: "yǔ" }, "custom-other"));
  assert.deepEqual(s.prompt, first);
  for (const edit of [{ ...original, pinyin: "kā fēi yīn" }, { hanzi: "咖啡豆", pinyin: "kāfēidòu" }]) {
    const oldId = s.prompt!.id;
    assert.ok(saveCustom(s, edit, id));
    assert.notEqual(s.prompt!.id, oldId);
    assert.deepEqual(s.prompt, { ...first, id: s.prompt!.id });
  }
});

test("each reading of 谁 resolves to the same catalogue entry exactly once", () => {
  for (const pinyin of ["shéi", "shuí", "shui2", "shéi/shuí"]) {
    assert.deepEqual(searchCatalogue(pinyin).filter(id => id === "谁"), ["谁"]);
    assert.deepEqual(catalogueMatches({ hanzi: "谁", pinyin }), ["谁"]);
  }
  assert.deepEqual(searchCatalogue("sh").filter(id => id === "谁"), ["谁"]);
  assert.deepEqual(catalogueMatches({ hanzi: "花", pinyin: "huā" }), ["花", "花#357"]);
});

test("Personal filters keep exact matches first and support names with a middle dot", () => {
  const custom = { "custom-name": { hanzi: "马·云", pinyin: "Mǎ Yún" } };
  const ids = ["还是", "还#678", "还", "custom-name"];
  assert.deepEqual(searchCatalogue("还", ids, custom), ["还#678", "还", "还是"]);
  for (const query of ["马·云", "马云", "ma3 yun2"])
    assert.deepEqual(searchCatalogue(query, ids, custom), ["custom-name"]);
});
