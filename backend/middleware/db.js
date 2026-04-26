const fs = require('fs');
const path = require('path');

const dbPath = (name) => path.join(__dirname, '../models', `${name}.json`);

const read = (name) => {
  try {
    const data = fs.readFileSync(dbPath(name), 'utf8');
    return JSON.parse(data);
  } catch {
    return [];
  }
};

const write = (name, data) => {
  fs.writeFileSync(dbPath(name), JSON.stringify(data, null, 2));
};

module.exports = { read, write };
