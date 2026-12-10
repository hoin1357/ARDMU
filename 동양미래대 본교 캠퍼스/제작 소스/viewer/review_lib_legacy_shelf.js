// The baked plan crop still contains the original low 4-by-3 shelf. This review
// has a replacement anchored at the same position, so discard only its nine
// exact, audited leaf meshes from the loaded scene, never from the campus GLBs.
const legacyShelfCounts = new Map(Object.entries({
  amber:36, blue:48, 'chalk.001':444, coral:36, 'denim.002':48,
  green:48, 'paper.001':576, plum:36, 'sky-ink.001':288
}).map(([name,count])=>['lib-4f · lib-4f '+name,count]));

export function removeLegacyLibraryShelf(model) {
  const matches = new Map();
  let unexpected = false;
  model.traverse(node=>{
    const name = node.userData.name;
    if (!legacyShelfCounts.has(name) || node.userData.campus_plan_photo !== 'lib-4f') return;
    const g = node.geometry;
    const count = g?.getIndex()?.count ?? g?.getAttribute('position')?.count;
    if (!node.isMesh || !node.parent || node.children.length ||
        count !== 3 * legacyShelfCounts.get(name) || matches.has(name)) {
      unexpected = true;
      return;
    }
    matches.set(name,node);
  });
  if (unexpected || matches.size !== legacyShelfCounts.size) return 0;
  for (const node of matches.values()) node.parent.remove(node);
  return matches.size;
}
