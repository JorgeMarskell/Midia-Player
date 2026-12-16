import { icon } from './icons.js';

const VIDEO_EXT = /\.(mp4|webm|ogg|mkv|avi|mov|m4v|wmv|flv|mpeg|mpg|3gp|mp3|wav|m4a|aac)$/i;
const SAVED_EDITS_KEY = 'midiaplayer_saved_edits';

let tree = null;
let flatList = [];
let currentPath = null;
const expanded = new Set(['__saved_edits__']);
let ctx = null;

export function fileName(p) {
  return p.replace(/\\/g, '/').split('/').pop();
}

export function getFlatList() { return flatList; }
export function getCurrentPath() { return currentPath; }
export function setCurrentPath(p) { currentPath = p; }
export function findIndexByPath(p) { return flatList.findIndex((v) => v.path === p); }

export function getSavedEdits() {
  try {
    const raw = localStorage.getItem(SAVED_EDITS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function saveEditProject(project) {
  try {
    const list = getSavedEdits();
    const id = project.id || `proj_${Date.now()}`;
    const idx = list.findIndex(p => p.id === id || (p.mainPath === project.mainPath && p.title === project.title));
    const toSave = {
      ...project,
      id,
      updatedAt: Date.now(),
      createdAt: (idx >= 0 ? list[idx].createdAt : Date.now())
    };
    if (idx >= 0) {
      list[idx] = toSave;
    } else {
      list.unshift(toSave);
    }
    localStorage.setItem(SAVED_EDITS_KEY, JSON.stringify(list));
    if (ctx) renderTree(ctx.listEl, ctx.countEl, ctx.onSelect, ctx.onOpenProject);
    return toSave;
  } catch (e) {
    console.error('Failed to save edit project:', e);
    return null;
  }
}

export function deleteSavedEdit(id) {
  try {
    const list = getSavedEdits().filter(p => p.id !== id);
    localStorage.setItem(SAVED_EDITS_KEY, JSON.stringify(list));
    if (ctx) renderTree(ctx.listEl, ctx.countEl, ctx.onSelect, ctx.onOpenProject);
  } catch (e) {
    console.error('Failed to delete saved edit:', e);
  }
}

export function setFromFiles(paths) {
  tree = null;
  const uniquePaths = [...new Set(paths || [])];
  flatList = uniquePaths.filter((p) => VIDEO_EXT.test(p)).map((p) => ({ path: p, name: fileName(p) }));
  expanded.clear();
  expanded.add('__saved_edits__');
}

export function setFromTree(folderTree) {
  tree = folderTree;
  flatList = flattenTree(folderTree);
  expanded.clear();
  expanded.add('__saved_edits__');
  if (tree?.path) expanded.add(tree.path);
}

function flattenTree(node, list = []) {
  if (!node) return list;
  if (node.type === 'video' || node.type === 'audio') { list.push({ path: node.path, name: node.name }); return list; }
  for (const c of node.children || []) flattenTree(c, list);
  return list;
}

function toggle(path) {
  if (expanded.has(path)) expanded.delete(path);
  else expanded.add(path);
  if (ctx) renderTree(ctx.listEl, ctx.countEl, ctx.onSelect, ctx.onOpenProject);
}

function startRename(lblEl, path, currentName) {
  if (!path || !window.midiaPlayer?.renameFile) return;
  const parent = lblEl.parentElement;
  if (!parent) return;

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'tree-rename-input';
  input.value = currentName;

  let finished = false;
  const finish = async (commit) => {
    if (finished) return;
    finished = true;
    const newName = input.value.trim();
    if (commit && newName && newName !== currentName) {
      try {
        const res = await window.midiaPlayer.renameFile(path, newName);
        if (res?.ok) {
          // Atualiza referências na lista e no tree
          const item = flatList.find(f => f.path === path);
          if (item) {
            item.path = res.newPath;
            item.name = res.newName;
          }
          if (currentPath === path) currentPath = res.newPath;
          if (tree) updateTreePath(tree, path, res.newPath, res.newName);
        } else {
          alert(`Erro ao renomear: ${res?.error || 'falha desconhecida'}`);
        }
      } catch (err) {
        alert(`Erro ao renomear: ${err.message}`);
      }
    }
    if (ctx) renderTree(ctx.listEl, ctx.countEl, ctx.onSelect, ctx.onOpenProject);
  };

  input.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') { finish(true); }
    else if (e.key === 'Escape') { finish(false); }
  });
  input.addEventListener('blur', () => finish(true));
  input.addEventListener('click', (e) => e.stopPropagation());
  input.addEventListener('dblclick', (e) => e.stopPropagation());

  lblEl.replaceWith(input);
  input.focus();
  const dotIdx = currentName.lastIndexOf('.');
  if (dotIdx > 0) input.setSelectionRange(0, dotIdx);
  else input.select();
}

function updateTreePath(node, oldPath, newPath, newName) {
  if (!node) return;
  if (node.path === oldPath) {
    node.path = newPath;
    node.name = newName;
  }
  for (const c of node.children || []) {
    updateTreePath(c, oldPath, newPath, newName);
  }
}

function row(label, depth, isFolder, isOpen, path, onSelect, onOpenProject = null, extra = {}) {
  const el = document.createElement('div');
  el.className = `tree-item${isFolder ? ' folder' : ' file'}${!isFolder && path === currentPath ? ' active' : ''}`;
  el.style.paddingLeft = `${8 + depth * 12}px`;

  const chevron = isFolder
    ? `<span class="chev">${icon(isOpen ? 'chevronDown' : 'chevronRight', 11)}</span>`
    : '<span class="chev empty"></span>';
  const ico = isFolder
    ? icon(isOpen ? 'folderOpen' : 'folder', 13)
    : icon(extra.isSavedProject ? 'film' : 'video', 13);
  el.innerHTML = `${chevron}<span class="ico">${ico}</span><span class="lbl" title="${path || label}">${label}</span>`;

  const lblEl = el.querySelector('.lbl');

  if (!isFolder && path && !extra.isSavedProject) {
    lblEl.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      e.preventDefault();
      startRename(lblEl, path, label);
    });
  }

  el.addEventListener('click', (e) => {
    e.stopPropagation();
    if (isFolder) {
      toggle(path);
    } else if (extra.isSavedProject && onOpenProject) {
      onOpenProject(extra.project);
    } else {
      onSelect(path);
    }
  });

  return el;
}

function renderNode(node, container, depth, onSelect, onOpenProject) {
  if (node.type === 'video' || node.type === 'audio') {
    container.appendChild(row(node.name, depth, false, false, node.path, onSelect, onOpenProject));
    return;
  }
  const open = expanded.has(node.path);
  container.appendChild(row(node.name, depth, true, open, node.path, onSelect, onOpenProject));
  if (open && node.children) {
    for (const child of node.children) renderNode(child, container, depth + 1, onSelect, onOpenProject);
  }
}

export function renderTree(listEl, countEl, onSelect, onOpenProject) {
  if (!listEl) return;
  ctx = { listEl, countEl, onSelect, onOpenProject };
  listEl.innerHTML = '';

  const savedEdits = getSavedEdits();
  const totalCount = flatList.length + savedEdits.length;
  if (countEl) countEl.textContent = totalCount;

  // 1. Renderiza Pasta de Edições Salvas no topo
  const isSavedOpen = expanded.has('__saved_edits__');
  const savedFolderRow = row(`Edições Salvas (${savedEdits.length})`, 0, true, isSavedOpen, '__saved_edits__', onSelect, onOpenProject, { isSavedFolder: true });
  listEl.appendChild(savedFolderRow);

  if (isSavedOpen) {
    if (savedEdits.length === 0) {
      const emptyRow = document.createElement('div');
      emptyRow.className = 'tree-item';
      emptyRow.style.paddingLeft = '24px';
      emptyRow.style.opacity = '0.5';
      emptyRow.style.fontSize = '11px';
      emptyRow.textContent = '(Nenhuma edição salva)';
      listEl.appendChild(emptyRow);
    } else {
      savedEdits.forEach((proj) => {
        const pRow = row(proj.title || fileName(proj.mainPath), 1, false, false, proj.mainPath, onSelect, onOpenProject, { isSavedProject: true, project: proj });
        listEl.appendChild(pRow);
      });
    }
  }

  // 2. Renderiza arquivos / pastas normais
  if (!tree) {
    flatList.forEach((item) => listEl.appendChild(row(item.name, 0, false, false, item.path, onSelect, onOpenProject)));
    return;
  }

  const open = expanded.has(tree.path);
  listEl.appendChild(row(tree.name, 0, true, open, tree.path, onSelect, onOpenProject));
  if (open) {
    for (const child of tree.children || []) renderNode(child, listEl, 1, onSelect, onOpenProject);
  }
}
