import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildCorrectMessages,
  buildTranscribeMessages,
  bytesToBase64,
  computeScore,
  detectImageType,
  extractModelText,
  modelParams,
  normalizeCorrection,
  normalizeTranscription,
  parseJsonLoose,
  validateCorrectText,
} from "../src/lib.js";

test("detectImageType reconnaît les signatures réelles", () => {
  assert.equal(detectImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0])), "image/jpeg");
  assert.equal(
    detectImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])),
    "image/png"
  );
  const webp = new Uint8Array(12);
  webp.set([... "RIFF"].map((c) => c.charCodeAt(0)), 0);
  webp.set([... "WEBP"].map((c) => c.charCodeAt(0)), 8);
  assert.equal(detectImageType(webp), "image/webp");
  assert.equal(detectImageType(new Uint8Array([1, 2, 3])), null);
  assert.equal(detectImageType(new TextEncoder().encode("<html>pas une image</html>")), null);
});

test("bytesToBase64 round-trip", () => {
  const bytes = new Uint8Array([0, 1, 2, 250, 251, 252]);
  assert.deepEqual([...Buffer.from(bytesToBase64(bytes), "base64")], [...bytes]);
});

test("prompt de transcription : fidélité et image en data URI", () => {
  const [msg] = buildTranscribeMessages("data:image/jpeg;base64,AAAA");
  assert.equal(msg.content[1].type, "image_url");
  assert.equal(msg.content[1].image_url.url, "data:image/jpeg;base64,AAAA");
  assert.match(msg.content[0].text, /Ne corrige RIEN/);
  assert.match(msg.content[0].text, /\[illisible\]/);
});

test("prompt de correction : catégories et texte encadré", () => {
  const [msg] = buildCorrectMessages("Les enfant joue.");
  assert.match(msg.content, /<copie>\nLes enfant joue\.\n<\/copie>/);
  assert.match(msg.content, /"homophone"/);
});

test("validateCorrectText borne les entrées", () => {
  assert.equal(validateCorrectText("  Bonjour  ").text, "Bonjour");
  assert.equal(validateCorrectText("").ok, false);
  assert.equal(validateCorrectText(null).ok, false);
  assert.equal(validateCorrectText("a".repeat(8001)).ok, false);
});

test("computeScore : -0,5 par faute, plancher 0", () => {
  assert.equal(computeScore(0), 20);
  assert.equal(computeScore(7), 16.5);
  assert.equal(computeScore(40), 0);
  assert.equal(computeScore(100), 0);
});

test("extractModelText couvre les formats Workers AI", () => {
  assert.equal(extractModelText({ response: "abc" }), "abc");
  assert.equal(extractModelText({ choices: [{ message: { content: "def" } }] }), "def");
  assert.equal(extractModelText({ response: { lignes: [] } }), '{"lignes":[]}');
  assert.equal(extractModelText({ result: { response: "ghi" } }), "ghi");
  assert.equal(extractModelText(null), "");
});

test("parseJsonLoose tolère les clôtures markdown", () => {
  assert.deepEqual(parseJsonLoose('```json\n{"lignes":["a"]}\n```'), { lignes: ["a"] });
  assert.equal(parseJsonLoose("pas de json"), null);
});

test("normalizeTranscription garde les fautes et les incertains", () => {
  const t = normalizeTranscription(
    {
      lignes: ["", "Cet dictée comporte trop de faute.", "un plus grand efort.", ""],
      incertains: [{ mot: "efort", ligne: 3, alternatives: ["effort"] }, { mot: "" }],
    },
    ""
  );
  assert.equal(t.texte, "Cet dictée comporte trop de faute.\nun plus grand efort.");
  assert.equal(t.incertains.length, 1);
  assert.equal(t.incertains[0].mot, "efort");
});

test("normalizeTranscription replie sur le texte brut sans JSON", () => {
  const t = normalizeTranscription(null, "ligne un\nligne deux");
  assert.deepEqual(t.lignes, ["ligne un", "ligne deux"]);
});

test("normalizeCorrection calcule la note et filtre les catégories", () => {
  const c = normalizeCorrection(
    {
      texte_corrige: "Cette dictée comporte trop de fautes.",
      fautes: [
        { original: "Cet", correction: "Cette", categorie: "accord", explication: "dictée est féminin" },
        { original: "faute", correction: "fautes", categorie: "nimporte quoi", explication: "" },
        { original: "x", correction: "x", categorie: "accord" },
      ],
    },
    "Cet dictée comporte trop de faute."
  );
  assert.equal(c.nombre_fautes, 2);
  assert.equal(c.note, 19);
  assert.equal(c.fautes[1].categorie, "autre");
});

test("modelParams désactive le raisonnement Gemma 4 seulement", () => {
  assert.deepEqual(modelParams("@cf/google/gemma-4-26b-a4b-it", 100).chat_template_kwargs, {
    enable_thinking: false,
  });
  assert.equal(modelParams("@cf/mistralai/mistral-small-3.1-24b-instruct", 100).chat_template_kwargs, undefined);
});
