"""Material de obsidiana del brazo derecho: placas de roca negra con grietas de lava (Voronoi 3D en reposo).
Coherente desde cualquier angulo, a diferencia de la proyeccion de la hoja, que solo veia la cara frontal."""
import sys, numpy as np, trimesh
from scipy.spatial import cKDTree
import rig
src, dst = sys.argv[1], sys.argv[2]
m = trimesh.load(src, force='mesh'); v = m.vertices; col = m.visual.vertex_colors[:, :3].astype(float)
W = rig.skin_weights(m, cache='weights_cara_v2.npy')
arm = W[:, [rig.IDX[n] for n in ('upper_R', 'fore_R', 'hand_R')]].sum(1)
# zona del brazo de obsidiana (incluye el hombro); transicion suave hacia el pecho
mask = np.clip((arm - 0.35) / 0.4, 0, 1) * np.clip((-v[:, 0] - 0.2) / 0.05, 0, 1)
rs = np.random.RandomState(7)
lo, hi = v[mask > 0].min(0) - 0.05, v[mask > 0].max(0) + 0.05
seeds = lo + rs.rand(700, 3) * (hi - lo)
d, _ = cKDTree(seeds).query(v, k=2)
gap = d[:, 1] - d[:, 0]
crack = np.clip(1 - gap / 0.0045, 0, 1) ** 1.2
glow = np.clip(1 - gap / 0.012, 0, 1) ** 2.5
cell_shade = (d[:, 0] / 0.07).clip(0, 1)
rock = np.c_[38 - 14 * cell_shade, 30 - 12 * cell_shade, 34 - 12 * cell_shade] + rs.randn(len(v), 1) * 3
lava = np.array([255, 92, 28]); ember = np.array([170, 24, 14])
c = rock * (1 - glow[:, None]) + ember * glow[:, None]
c = c * (1 - crack[:, None]) + lava * crack[:, None]
# conserva algo del tono original donde la proyeccion era buena (cara frontal)
out = col * (1 - mask[:, None]) + (0.8 * c + 0.2 * col) * mask[:, None]
m.visual = trimesh.visual.ColorVisuals(m, vertex_colors=np.c_[np.clip(out, 0, 255), np.full(len(v), 255)].astype(np.uint8))
m.export(dst); print('vertices de obsidiana', int((mask > 0.5).sum()))
