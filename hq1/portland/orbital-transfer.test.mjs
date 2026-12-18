import test from 'node:test';
import assert from 'node:assert/strict';
import {readOrbitalTransfer,orbitalReturnURL} from './orbital-transfer.mjs';
import {createSpaceshipArrival} from './spaceship-arrival.mjs';
test('validated airport heading wraps around',()=>{
 assert.deepEqual(readOrbitalTransfer('?flightVersion=1&arrival=spaceship&airport=pdx&heading=-90','pdx'),{airport:'pdx',heading:270});
 assert.equal(readOrbitalTransfer('?flightVersion=1&arrival=spaceship&airport=dca','pdx'),null);
});
test('return destination is fixed and heading normalized',()=>{
 const u=new URL(orbitalReturnURL('dca',-Math.PI/2));
 assert.equal(u.origin,'https://1age.world');
 assert.equal(u.searchParams.get('heading'),'270');
 assert.equal(orbitalReturnURL('unknown',0),null);
});
test('landing requires runway, altitude and low speed; departure enables ascent',()=>{
 const ship=createSpaceshipArrival('?arrival=spaceship','pdx');
 assert.equal(ship.confirmLanding(),false);
 Object.assign(ship.state,{x:30,y:1,speed:0});
 assert.equal(ship.confirmLanding(),false);
 Object.assign(ship.state,{x:0,speed:3});
 assert.equal(ship.confirmLanding(),false);
 ship.state.speed=0;
 assert.equal(ship.confirmLanding(),true);
 assert.equal(ship.depart(),true);
 for(let i=0;i<400;i++)ship.tick(.05,{climb:1});
 assert.equal(ship.readyForOrbit(),true);
});

test('reject mismatched airports and unsupported protocol versions',()=>{
 assert.equal(createSpaceshipArrival('?arrival=spaceship&airport=dca','pdx'),null);
 assert.equal(createSpaceshipArrival('?arrival=spaceship&flightVersion=2','pdx'),null);
});
test('reject invalid touchdown state and repeated landing',()=>{
 const ship=createSpaceshipArrival('?arrival=spaceship','dca');
 Object.assign(ship.state,{x:0,y:1,z:0,speed:0});
 for(const [key,value] of [['x',NaN],['y',0],['z',Infinity],['speed',-1]]){
  const previous=ship.state[key];
  ship.state[key]=value;
  assert.equal(ship.confirmLanding(),false);
  ship.state[key]=previous;
 }
 assert.equal(ship.confirmLanding(),true);
 assert.equal(ship.confirmLanding(),false);
});

for (const airport of ['pdx', 'dca']) {
  test(airport + ' keeps low flight inside all four runway edges until clear', () => {
    for (const [axis, edge, yaw] of [
      ['x', 20, -Math.PI / 2], ['x', -20, Math.PI / 2],
      ['z', 550, Math.PI], ['z', -550, 0]
    ]) {
      const ship = createSpaceshipArrival('?arrival=spaceship', airport);
      Object.assign(ship.state, {x: 0, z: 0, y: 2, speed: 60, yaw});
      ship.state[axis] = edge - Math.sign(edge);
      ship.tick(0.05);
      assert.equal(ship.state.y, 2);
      assert.equal(ship.state[axis], edge);
      for (let i = 0; i < 9; i++) ship.tick(0.05, {climb: 1});
      assert.ok(Math.abs(ship.state[axis]) > Math.abs(edge));
      assert.ok(ship.state.y >= 8);
    }
  });
}

test('a slow flight frame applies the same movement as two short frames', () => {
  const single = createSpaceshipArrival('?arrival=spaceship', 'pdx');
  const split = createSpaceshipArrival('?arrival=spaceship', 'pdx');
  const controls = {turn: 1, throttle: 1, climb: -1};
  single.tick(0.1, controls);
  split.tick(0.05, controls);
  split.tick(0.05, controls);
  assert.deepEqual(single.state, split.state);
});

test('a long pause has bounded flight catch-up', () => {
  const paused = createSpaceshipArrival('?arrival=spaceship', 'dca');
  const bounded = createSpaceshipArrival('?arrival=spaceship', 'dca');
  paused.tick(30, {climb: 1});
  bounded.tick(0.2, {climb: 1});
  assert.equal(paused.state.y, bounded.state.y);
  assert.ok(Math.abs(paused.state.y - 123.6) < 1e-9);
});
