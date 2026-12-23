"""Measures a 3D model. Geometry only, no prices."""
import zipfile
from pathlib import Path

import trimesh

BUILD_MM = (300, 300, 400)
SMALLEST_MM = 5                      # under this, the file was probably saved in metres or inches
MAX_UNZIPPED = 600 * 1024 * 1024     # a 3MF is a zip, and a tiny zip can unpack to something huge
FILE_TYPES = ("stl", "obj", "3mf")


class BadModel(Exception):
    """The file can't be read as a 3D model. The message is shown to the customer."""


def load_mesh(path: Path, file_type: str) -> trimesh.Trimesh:
    unreadable = BadModel("We couldn't read this file as a 3D model.")
    try:
        if file_type == "3mf":
            with zipfile.ZipFile(path) as z:
                if sum(i.file_size for i in z.infolist()) > MAX_UNZIPPED:
                    raise BadModel("This 3MF file is too large once unpacked.")
        with path.open("rb") as f:
            mesh = trimesh.load_mesh(f, file_type=file_type)
        if isinstance(mesh, trimesh.Scene):
            mesh = mesh.to_mesh()
        if file_type == "3mf" and mesh.units and mesh.units not in ("mm", "millimeter", "millimeters"):
            mesh.convert_units("millimeters")
    except BadModel:
        raise
    except Exception as err:         # trimesh raises many different types for broken files
        raise unreadable from err
    if not len(mesh.faces) or not (mesh.extents > 0).any():
        raise unreadable
    # OBJ files often repeat a corner once per face, which would look like gaps
    mesh.merge_vertices(merge_tex=True, merge_norm=True)
    return mesh


def analyze(path: Path, file_type: str) -> dict:
    mesh = load_mesh(path, file_type)
    size = [float(s) for s in mesh.extents]
    if mesh.is_watertight and not mesh.is_winding_consistent:
        try:
            mesh.fix_normals()
        except Exception:   # some repairs need scipy, which isn't installed: report gaps instead of failing
            pass
    closed = bool(mesh.is_volume or (mesh.is_watertight and mesh.is_winding_consistent))
    # Sorted, so a long thin part counts as fitting when it only needs turning
    fits = all(s <= b for s, b in zip(sorted(size), sorted(BUILD_MM)))

    warnings = []
    if not fits:
        warnings.append("Larger than our 300 × 300 × 400 mm printer. It may need to be scaled down or printed in parts.")
    if max(size) < SMALLEST_MM:
        warnings.append("This model is very small. Please check it was exported in millimetres.")
    if not closed:
        warnings.append("The model has gaps in its surface, so we can't measure its volume. Our team will check it.")

    return {
        "size_mm": [round(s, 2) for s in size],
        # Without a closed surface there is no true volume, so don't report a wrong one
        "volume_cm3": round(abs(float(mesh.volume)) / 1000, 3) if closed else None,
        "area_cm2": round(float(mesh.area) / 100, 3),
        "fits": fits,
        "closed": closed,
        "warnings": warnings,
    }
