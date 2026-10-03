const assert = require('node:assert/strict');
const fn = require('./utils/escapeMongoUri.js');

assert.equal(
  fn('mongodb+srv://user:p@ss@cluster.example.net/db?retryWrites=true'),
  'mongodb+srv://user:p%40ss@cluster.example.net/db?retryWrites=true'
);
assert.equal(
  fn('mongodb+srv://user:p%40ss@cluster.example.net/db'),
  'mongodb+srv://user:p%40ss@cluster.example.net/db'
);
assert.equal(
  fn('mongodb+srv://user@name:p@ss@cluster.example.net/db?retryWrites=true&w=majority'),
  'mongodb+srv://user%40name:p%40ss@cluster.example.net/db?retryWrites=true&w=majority'
);
console.log('Mongo URI escaping checks passed');
