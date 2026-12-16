const path = require('path');
const fs = require('fs');

const VIDEO_EXTENSIONS = new Set([
  '.mp4', '.webm', '.ogg', '.mkv', '.avi', '.mov', '.m4v', '.wmv', '.flv', '.mpeg', '.mpg', '.3gp',
]);

function scanDirectory(dirPath) {
  let entries;
  try {
    entries = fs.readdirSync(dirPath, { withFileTypes: true });
  } catch {
    return [];
  }

  const children = [];
  const dirs = entries.filter((e) => e.isDirectory()).sort((a, b) => a.name.localeCompare(b.name));
  const files = entries.filter((e) => e.isFile()).sort((a, b) => a.name.localeCompare(b.name));

  for (const dir of dirs) {
    const fullPath = path.join(dirPath, dir.name);
    const sub = scanDirectory(fullPath);
    if (sub.length) children.push({ type: 'folder', name: dir.name, path: fullPath, children: sub });
  }

  for (const file of files) {
    if (VIDEO_EXTENSIONS.has(path.extname(file.name).toLowerCase())) {
      children.push({ type: 'video', name: file.name, path: path.join(dirPath, file.name) });
    }
  }

  return children;
}

function buildFolderTree(folderPath) {
  return { type: 'root', name: path.basename(folderPath), path: folderPath, children: scanDirectory(folderPath) };
}

function flattenTree(node, list = []) {
  if (!node) return list;
  if (node.type === 'video') {
    list.push({ path: node.path, name: node.name });
    return list;
  }
  for (const child of node.children || []) flattenTree(child, list);
  return list;
}

module.exports = { buildFolderTree, flattenTree };
