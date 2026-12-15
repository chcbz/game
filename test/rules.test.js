import test from 'node:test';
import assert from 'node:assert/strict';
import {freeIndex, moveTiles, snakeStep, toggleLights} from '../public/rules.js';

test('2048 merges each tile at most once and records points', () => {
  const original = [2,2,4,4, 2,2,2,2, 0,0,0,0, 0,0,0,0];
  const result = moveTiles(original,'left');
  assert.deepEqual(result.board.slice(0,8),[4,8,0,0, 4,4,0,0]);
  assert.equal(result.points,20);
  assert.equal(result.changed,true);
  assert.deepEqual(original.slice(0,4),[2,2,4,4]);
  assert.deepEqual(moveTiles(original,'right').board.slice(0,4),[0,0,4,8]);
});

test('2048 shifts vertically and spots blocked sides', () => {
  const board = [2,0,0,0, 2,0,0,0, 4,0,0,0, 0,0,0,0];
  assert.deepEqual(moveTiles(board,'down').board,[0,0,0,0, 0,0,0,0, 4,0,0,0, 4,0,0,0]);
  assert.deepEqual(moveTiles(board,'up').board,[4,0,0,0, 4,0,0,0, 0,0,0,0, 0,0,0,0]);
  assert.equal(moveTiles(board,'left').changed,false);
});

test('snake grows after eating and detects walls and occupied cells', () => {
  assert.deepEqual(snakeStep([5,4,0],'right',6,4),{body:[6,5,4,0],ate:true});
  assert.equal(snakeStep([7,6,5],'right',8,4),null);
  assert.equal(snakeStep([5,6,10,9,8],'down',0,4),null);
  assert.deepEqual(snakeStep([5,6,10,9],'down',0,4),{body:[9,5,6,10],ate:false});
  assert.equal(freeIndex([0,1,0],value => !value, () => .9),2);
  assert.equal(freeIndex([1],value => !value),-1);
});

test('lights flip only the relevant neighbors, with no edge wraparound', () => {
  const empty = Array(25).fill(false);
  const corner = toggleLights(empty,4);
  assert.deepEqual(corner.flatMap((on,i) => on ? [i] : []),[3,4,9]);
  assert.deepEqual(toggleLights(corner,4),empty);
  assert.deepEqual(toggleLights(empty,12).flatMap((on,i) => on ? [i] : []),[7,11,12,13,17]);
});
