"use strict";

const fs = require("node:fs");

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const inputName = fs.readdirSync(inputDir).find((name) => name.endsWith(".in"));

if (!inputName) throw new Error(`No .in input file found in ${inputDir}`);

const input = fs.readFileSync(`${inputDir}/${inputName}`);
const targetCapacity = Math.min(1 << 17, Math.max(16, input.length >> 2));
let capacity = 16;
while (capacity < targetCapacity) capacity <<= 1;
let mask = capacity - 1;
let starts = new Int32Array(capacity);
let ends = new Int32Array(capacity);
let counts = new Uint32Array(capacity);
let hashes = new Uint32Array(capacity);
let occupied = [];
let distinct = 0;

function growTable() {
  const oldOccupied = occupied;
  const oldDistinct = distinct;
  const oldStarts = starts;
  const oldEnds = ends;
  const oldCounts = counts;
  const oldHashes = hashes;
  capacity <<= 1;
  mask = capacity - 1;
  starts = new Int32Array(capacity);
  ends = new Int32Array(capacity);
  counts = new Uint32Array(capacity);
  hashes = new Uint32Array(capacity);
  occupied = [];

  for (let i = 0; i < oldDistinct; i++) {
    const old = oldOccupied[i];
    let slot = oldHashes[old] & mask;
    while (counts[slot] !== 0) slot = (slot + 1) & mask;
    starts[slot] = oldStarts[old];
    ends[slot] = oldEnds[old];
    counts[slot] = oldCounts[old];
    hashes[slot] = oldHashes[old];
    occupied.push(slot);
  }
}

for (let i = 0; i < input.length;) {
  while (i < input.length && input[i] <= 32) i++;
  if (i === input.length) break;

  const start = i;
  let hash = 2166136261;
  while (i < input.length && input[i] >= 97 && input[i] <= 122) {
    hash = Math.imul(hash ^ input[i], 16777619) >>> 0;
    i++;
  }
  const end = i;
  hash = (hash ^ (hash >>> 16)) >>> 0;

  if (distinct * 2 === capacity) growTable();

  let slot = hash & mask;
  while (counts[slot] !== 0) {
    if (hashes[slot] === hash && ends[slot] - starts[slot] === end - start) {
      let offset = 0;
      while (offset < end - start && input[starts[slot] + offset] === input[start + offset]) offset++;
      if (offset === end - start) break;
    }
    slot = (slot + 1) & mask;
  }

  if (counts[slot] === 0) {
    counts[slot] = 1;
    starts[slot] = start;
    ends[slot] = end;
    hashes[slot] = hash;
    occupied.push(slot);
    distinct++;
  } else {
    counts[slot]++;
  }
}

function lexicallyBefore(left, right) {
  const leftStart = starts[left];
  const rightStart = starts[right];
  const leftLength = ends[left] - leftStart;
  const rightLength = ends[right] - rightStart;
  const commonLength = Math.min(leftLength, rightLength);
  for (let i = 0; i < commonLength; i++) {
    const difference = input[leftStart + i] - input[rightStart + i];
    if (difference !== 0) return difference < 0;
  }
  return leftLength < rightLength;
}

const best = [];
for (let index = 0; index < distinct; index++) {
  const slot = occupied[index];
  if (best.length === 10 && counts[slot] < counts[best[9]]) continue;
  let position = 0;
  while (position < best.length) {
    const current = best[position];
    if (counts[slot] > counts[current]
      || (counts[slot] === counts[current] && lexicallyBefore(slot, current))) break;
    position++;
  }
  if (position < 10) {
    best.splice(position, 0, slot);
    if (best.length > 10) best.pop();
  }
}

const output = best.map((slot) =>
  `${input.toString("ascii", starts[slot], ends[slot])} ${counts[slot]}`).join("\n");
fs.writeFileSync(
  `${outputDir}/${inputName.slice(0, -3)}.out`,
  output.length === 0 ? "" : `${output}\n`,
);
