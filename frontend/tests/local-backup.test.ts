import assert from 'node:assert/strict';
import test from 'node:test';
import { checkBackupSize, MAX_BACKUP_BYTES, parseBackupJson } from '../src/backup-json.ts';
import { activeCards, emptySnapshot, importAsNewDecks, makeCard, makeDeck, mergeSnapshots, rateCard, type Snapshot } from '../src/domain.ts';

const NOW = '2027-01-02T00:00:00.000Z';
function sample(): Snapshot {
  const deck = makeDeck('微分方程式', '', NOW);
  const card = makeCard(deck.id, '$y\' = 2x$', '$y=x^2+C$', NOW);
  const rated = rateCard(card, 2, NOW);
  return { ...emptySnapshot(NOW), decks: [deck], cards: [rated.card], reviews: [rated.review] };
}
test('offline JSON round trip preserves Unicode, TeX, IDs, and progress', () => {
  const original = sample();
  const source = parseBackupJson(JSON.stringify(original));
  assert.deepEqual(source, original);
  const restored = mergeSnapshots(emptySnapshot(NOW), source);
  assert.deepEqual(restored.decks, original.decks);
  assert.deepEqual(restored.cards, original.cards);
  assert.deepEqual(restored.reviews, original.reviews);
  assert.equal(mergeSnapshots(restored, source).reviews.length, 1);
});

test('JSON import as new decks resets progress and does not reuse IDs', () => {
  const original = sample();
  const fresh = importAsNewDecks(parseBackupJson(JSON.stringify(original)), NOW);
  assert.notEqual(fresh.decks[0].id, original.decks[0].id);
  assert.notEqual(fresh.cards[0].id, original.cards[0].id);
  assert.equal(fresh.cards[0].front, original.cards[0].front);
  assert.equal(fresh.cards[0].dueAt, NOW);
  assert.equal(fresh.cards[0].repetitions, 0);
  assert.deepEqual(fresh.reviews, []);
  assert.equal(activeCards(mergeSnapshots(original, fresh)).length, 2);
});

test('UTF-8 BOM is accepted; malformed and unsupported JSON are rejected', () => {
  const original = sample();
  assert.deepEqual(parseBackupJson('\uFEFF' + JSON.stringify(original)), original);
  assert.throws(() => parseBackupJson('{'));
  assert.throws(() => parseBackupJson(JSON.stringify({ schemaVersion: 2, decks: [], cards: [], reviews: [] })));
  assert.throws(() => parseBackupJson(JSON.stringify({ ...original, cards: [{ id: 'bad' }] })));
});
test('picker rejects oversized files before parsing', () => {
  checkBackupSize(undefined);
  checkBackupSize(MAX_BACKUP_BYTES);
  assert.throws(() => checkBackupSize(MAX_BACKUP_BYTES + 1), /20 MB/);
  assert.throws(() => checkBackupSize(NaN), /20 MB/);
});
