import io
import zipfile

import pytest
import trimesh

@pytest.fixture(autouse=True)
def _client(client):
    global api
    api = client


def send(data, kind="stl"):
    if isinstance(data, trimesh.Trimesh):
        data = data.export(file_type=kind)
    return api.post("/api/quotes/analyze", params={"type": kind}, content=data)


def box(*size):
    return trimesh.creation.box(extents=size)


@pytest.mark.parametrize("kind", ["stl", "obj", "3mf"])
def test_20mm_cube(kind):
    r = send(box(20, 20, 20), kind)
    assert r.status_code == 200, r.text
    assert r.json() == {"size_mm": [20, 20, 20], "volume_cm3": 8, "area_cm2": 24, "fits": True, "closed": True, "warnings": []}


def test_too_large():
    body = send(box(500, 20, 20)).json()
    assert body["fits"] is False and len(body["warnings"]) == 1


def test_long_part_fits_when_turned():
    assert send(box(350, 10, 10)).json()["fits"] is True


def test_very_small_warns():
    assert "millimetres" in send(box(0.02, 0.02, 0.02)).json()["warnings"][0]


def test_inside_out_model_still_has_positive_volume():
    mesh = box(20, 20, 20)
    mesh.invert()
    assert send(mesh).json()["volume_cm3"] == 8


def test_two_separate_parts_add_up():
    other = box(10, 10, 10)
    other.apply_translation([50, 0, 0])
    assert send(trimesh.util.concatenate([box(20, 20, 20), other])).json()["volume_cm3"] == 9


def test_gaps_mean_no_volume():
    mesh = box(20, 20, 20)
    mesh.update_faces([i > 1 for i in range(len(mesh.faces))])
    body = send(mesh).json()
    assert body["closed"] is False and body["volume_cm3"] is None


def test_3mf_in_inches_is_converted():
    out = io.BytesIO()
    with zipfile.ZipFile(io.BytesIO(box(1, 1, 1).export(file_type="3mf"))) as src, zipfile.ZipFile(out, "w") as dst:
        for name in src.namelist():
            dst.writestr(name, src.read(name).replace(b'unit="millimeter"', b'unit="inch"'))
    assert send(out.getvalue(), "3mf").json()["size_mm"] == [25.4, 25.4, 25.4]


@pytest.mark.parametrize("kind", ["stl", "obj", "3mf"])
@pytest.mark.parametrize("data", [b"", b"this is not a model", bytes(500)])
def test_bad_files_are_refused(kind, data):
    r = send(data, kind)
    assert r.status_code == 422 and isinstance(r.json()["error"], str)


def test_other_types_are_refused():
    assert send(b"x", "exe").status_code == 415
