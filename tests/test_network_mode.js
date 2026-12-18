'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const source=fs.readFileSync('app/src/main/assets/network_mode.js','utf8');
new Function('assert','window',source+`
const wifi={connected:true,validated:true,metered:false},cell={connected:true,validated:true,metered:true},captive={connected:true,validated:false,metered:false},none={connected:false,validated:false,metered:true};
assert.deepEqual(networkPreferences({}),{mode:'auto',metered:false,autoUpdate:false});
for(const status of [wifi,cell,captive,none])assert.equal(networkDecision({networkMode:'offline',networkMetered:true},status).allowed,false);
assert(networkDecision({networkMode:'auto'},wifi).allowed);assert(!networkDecision({networkMode:'auto'},cell).allowed);assert(networkDecision({networkMode:'auto',networkMetered:true},cell).allowed);
assert(networkDecision({networkMode:'online'},cell).allowed);assert(!networkDecision({networkMode:'online'},captive).allowed);assert(!networkDecision({networkMode:'online'},none).allowed);
assert(!networkDecision({networkMode:'auto'},null).allowed);assert.equal(networkPreferences({networkMode:'unsafe',networkMetered:'true'}).mode,'auto');
assert(!networkPreferences({networkMetered:'true'}).metered);assert.deepEqual(networkRestorePreferences({networkMode:'offline'}),{networkMode:'offline',networkMetered:false,networkAutoUpdate:false});
`)(assert,{});
console.log('PASS network policy matrix, validated connectivity, metered preference, offline override and device-local settings');
