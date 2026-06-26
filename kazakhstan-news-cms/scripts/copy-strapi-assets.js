const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const sourceDir = path.join(root, 'src');
const distSourceDir = path.join(root, 'dist', 'src');

function copyJsonFiles(fromDir, toDir) {
  if (!fs.existsSync(fromDir)) return;

  for (const entry of fs.readdirSync(fromDir, { withFileTypes: true })) {
    const from = path.join(fromDir, entry.name);
    const to = path.join(toDir, entry.name);

    if (entry.isDirectory()) {
      copyJsonFiles(from, to);
      continue;
    }

    if (entry.isFile() && entry.name.endsWith('.json')) {
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(from, to);
    }
  }
}

copyJsonFiles(sourceDir, distSourceDir);
