const assert = require('assert');
const { validar } = require('./contato.js');
assert.ok(validar({ site: 'x', nome: 'a', email: 'a@b.co', detalhes: 'd' }).spam);
assert.ok(validar({ nome: '', email: 'a@b.co', detalhes: 'd' }).erro);
assert.ok(validar({ nome: 'a', email: 'ruim', detalhes: 'd' }).erro);
assert.strictEqual(validar({ nome: ' Ana ', email: 'a@b.co', detalhes: 'oi' }).dados.nome, 'Ana');
console.log('ok');
