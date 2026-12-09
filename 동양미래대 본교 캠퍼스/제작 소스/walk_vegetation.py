"""Sample one-way landing surfaces from the same foliage visible in the GLB (Y up)."""
import numpy as np


def material_triangles(meta, tris, matches):
    sections = [tris[first:last] for first, last, material in meta.get('_primitive_materials', ())
                if matches(material)]
    if not sections:
        return None
    return sections[0] if len(sections) == 1 else np.concatenate(sections)


def planting_ground(meta, tris):
    """Actual outdoor soil and turf; mixed planter meshes also contain metal and sidewalls."""
    ground = ('천연잔디', '인조잔디', '식재 홈 흙', '식재 구역', '식재 흙', '식재대 흙',
              '화단 속 흙', '수림과 식재대 지피', '관목 아래 보이는 땅', '계단 옆 녹지')
    return material_triangles(meta, tris, lambda mat: any(word in mat for word in ground))


def leaf_material(mat):
    # Blender truncates long Korean material IDs. This particular sample is
    # the low hedge in the flowerbed below the university's main gate sign.
    return ('잎' in mat or '관목의 전정면' in mat or '생울타리 사진' in mat
            or mat.startswith('정문 서쪽 교명 담장 · 사진에서 확인한 낮은'))


def highest_leaves(tris, origin, spacing, shape):
    """Vertical intersections on a regular XZ grid. Never span the bounds of a tree row."""
    x = (tris[:, :, 0] - origin[0]) / spacing
    z = (tris[:, :, 2] - origin[1]) / spacing
    y = tris[:, :, 1]
    bx, cx = x[:, 1] - x[:, 0], x[:, 2] - x[:, 0]
    bz, cz = z[:, 1] - z[:, 0], z[:, 2] - z[:, 0]
    det = bx * cz - bz * cx
    valid = np.abs(det) > 1.e-7
    # A compact fan of rays matches a foot contact on sub-pixel gaps between
    # leaves. Nothing is filled across rows, or between distant crowns.
    reach = .18
    xmin = np.maximum(0, np.ceil(x.min(1) - reach).astype(int))
    zmin = np.maximum(0, np.ceil(z.min(1) - reach).astype(int))
    xmax = np.minimum(shape[1] - 1, np.floor(x.max(1) + reach).astype(int))
    zmax = np.minimum(shape[0] - 1, np.floor(z.max(1) + reach).astype(int))
    widths, depths = xmax - xmin, zmax - zmin
    height = np.full(shape, -np.inf)
    for j in range(int(depths.max()) + 1):
        row = valid & (depths >= j)
        if not np.any(row):
            continue
        for i in range(int(widths[row].max()) + 1):
            which = np.flatnonzero(row & (widths >= i))
            if not len(which):
                continue
            ix, iz = xmin[which] + i, zmin[which] + j
            dx, dz = ix - x[which, 0], iz - z[which, 0]
            for ox, oz in ((0., 0.), (-reach, -reach), (-reach, reach),
                           (reach, -reach), (reach, reach)):
                u = ((dx + ox) * cz[which] - (dz + oz) * cx[which]) / det[which]
                v = (bx[which] * (dz + oz) - bz[which] * (dx + ox)) / det[which]
                hit = (u >= 0.) & (v >= 0.) & (u + v <= 1.)
                t = which[hit]
                heights = y[t, 0] + u[hit] * (y[t, 1] - y[t, 0]) + v[hit] * (y[t, 2] - y[t, 0])
                np.maximum.at(height, (iz[hit], ix[hit]), heights)
    return height


def canopy_surface(group, name, meta, tris):
    """Highest rendered leaves per local patch; branches, trunks and signs are excluded."""
    if meta.get('component_role') == 'distant_scenery':
        return None
    if group == 'land' and meta.get('component_role') == 'continuous_canopy' and meta.get('photo41_courtyard_removed'):
        # This woodland already has a single triangulated outer crown. Use only
        # its upper November foliage. The skyline strip and terrain are separate.
        material = meta.get('woodland_surface_material', '7호관 산쪽 · 44번 늦가을 수림')
        crown = material_triangles(meta, tris, lambda mat: mat == material)
        if crown is not None:
            normals = np.cross(crown[:,1]-crown[:,0], crown[:,2]-crown[:,0])
            tops = crown[normals[:,1] > .50*np.linalg.norm(normals, axis=1)]
            return tops if len(tops) else None
    leaves = material_triangles(meta, tris, leaf_material)
    if leaves is None:
        return None
    # Disconnected decorative tips have a matching substantial crown below.
    # Alone they would materialise a second, suspended surface a few cm above it.
    if name.startswith('전정 관목 · 새순') or '잎끝' in name:
        return None
    if len(leaves) <= 600 and '연결된 수관' not in name:
        # Modelled hedge blocks and low planters have a genuine continuous top;
        # preserve their exact corners, especially on thin, diagonal borders.
        return leaves
    p = leaves.reshape(-1, 3)[:, [0, 2]]
    size = p.max(0) - p.min(0)
    if np.min(size) < .03:
        return None
    spacing = min(.44, max(.10, np.min(size) / 6))
    if np.max(size) > 35.:
        spacing = .75
    origin = np.floor(p.min(0) / spacing) * spacing
    nx, nz = np.ceil((p.max(0) - origin) / spacing).astype(int) + 1
    heights = highest_leaves(leaves, origin, spacing, (nz, nx))
    z, x = np.indices(heights.shape)
    vertices = np.stack((origin[0] + x * spacing, heights, origin[1] + z * spacing), axis=-1)
    # Choose the split that retains three supported corners at a boundary and
    # favours the smaller change in height across a fully covered cell.
    a,b,c,d = vertices[:-1,:-1],vertices[1:,:-1],vertices[1:,1:],vertices[:-1,1:]
    def difference(v, w):
        valid = np.isfinite(v[:,:,1]) & np.isfinite(w[:,:,1])
        return np.abs(np.subtract(v[:,:,1], w[:,:,1], out=np.full(valid.shape, np.inf), where=valid))
    ac = difference(a,c) <= difference(b,d)
    result = []
    for u,v,w,split in ((a,b,c,ac), (a,c,d,ac), (a,b,d,~ac), (b,c,d,~ac)):
        keep = split & np.isfinite(u[:,:,1]) & np.isfinite(v[:,:,1]) & np.isfinite(w[:,:,1])
        if np.any(keep):
            result.append(np.stack((u[keep], v[keep], w[keep]), axis=1))
    return np.concatenate(result) if result else None
