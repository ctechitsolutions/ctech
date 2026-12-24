import io

import pytest
from fastapi.testclient import TestClient
from PIL import Image

import main


@pytest.fixture(scope="module")
def client():
    with TestClient(main.app, raise_server_exceptions=False) as c:
        yield c


@pytest.fixture(autouse=True)
def fresh_limits():
    main._hits.clear()


def login(client, email="admin@example.com", password="test-password-1"):
    r = client.post("/auth/local-login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest.fixture(scope="module")
def admin(client):
    return login(client)


@pytest.fixture(scope="module")
def editor(client, admin):
    r = client.post("/admin/users", headers=admin,
                    json={"email": "ed@example.com", "password": "editor-pass-1", "role": "editor"})
    assert r.status_code == 201
    return login(client, "ed@example.com", "editor-pass-1")


def plan(client, slug="basic-plan-1"):
    return next(p for p in client.get("/content").json()["plans"] if p["slug"] == slug)


def test_content_has_seed_and_etag(client):
    r = client.get("/content")
    data = r.json()
    assert [p["price"] for p in data["plans"]] == [249, 299, 349, 449]
    assert len(data["services"]) == 6
    assert "updated_at" not in data["plans"][0]
    assert client.get("/content", headers={"If-None-Match": r.headers["etag"]}).status_code == 304


def test_every_admin_route_needs_login(client):
    checked = 0
    for route in main.app.routes:
        path = getattr(route, "path", "")
        if path.startswith("/admin"):
            for method in route.methods - {"HEAD"}:
                url = path.replace("{name}", "plans").replace("{key}", "hero").replace(
                    "{id}", "00000000-0000-0000-0000-000000000000")
                assert client.request(method, url, json={}).status_code == 401, (method, path)
                checked += 1
    assert checked >= 18


def test_editor_cannot_manage_staff(client, editor):
    assert client.get("/admin/users", headers=editor).status_code == 403
    assert client.get("/admin/c/plans", headers=editor).status_code == 200


def test_login_without_role_is_refused(client):
    main.store.create_user("nobody@example.com", "whatever-pass", None)
    h = login(client, "nobody@example.com", "whatever-pass")
    assert client.get("/admin/c/plans", headers=h).status_code == 403


def test_price_change_shows_on_site(client, editor):
    p = plan(client)
    change = {"collection": "plans", "id": p["id"], "price": 199.5, "compare_at_price": 349}
    assert client.patch("/admin/prices", headers=editor, json={"changes": [change]}).status_code == 200
    assert plan(client)["price"] == 199.5


def test_bad_price_saves_nothing(client, admin):
    a, b = plan(client, "standard-plan-1"), plan(client, "standard-plan-2")
    r = client.patch("/admin/prices", headers=admin, json={"changes": [
        {"collection": "plans", "id": a["id"], "price": 1, "compare_at_price": 2},
        {"collection": "plans", "id": b["id"], "price": 900, "compare_at_price": 749},
    ]})
    assert r.status_code == 422
    assert plan(client, "standard-plan-1")["price"] == a["price"]


@pytest.mark.parametrize("price", [-1, 1.999, "abc", None])
def test_invalid_prices(client, admin, price):
    p = plan(client)
    r = client.patch("/admin/prices", headers=admin, json={
        "changes": [{"collection": "plans", "id": p["id"], "price": price}]})
    assert r.status_code == 422


def test_item_lifecycle(client, admin):
    new = {"slug": "resume-review", "name": "Resume review", "price": 25}
    row = client.post("/admin/c/products", headers=admin, json=new).json()
    assert client.get("/content").json()["products"][0]["name"] == "Resume review"
    assert client.post("/admin/c/products", headers=admin, json=new).status_code == 409

    url = f"/admin/c/products/{row['id']}"
    edited = client.put(url, headers=admin, json={**new, "published": False, "updated_at": row["updated_at"]})
    assert edited.status_code == 200
    assert client.get("/content").json()["products"] == []
    # a form opened before that edit can't overwrite it
    assert client.put(url, headers=admin, json={**new, "updated_at": row["updated_at"]}).status_code == 409
    assert client.delete(url, headers=admin).status_code == 204
    assert client.delete(url, headers=admin).status_code == 404


def test_reorder(client, admin):
    ids = [r["id"] for r in client.get("/admin/c/faqs", headers=admin).json()]
    assert client.post("/admin/c/faqs/reorder", headers=admin, json={"ids": ids[::-1]}).status_code == 204
    assert [f["id"] for f in client.get("/content").json()["faqs"]] == ids[::-1]
    assert client.post("/admin/c/faqs/reorder", headers=admin, json={"ids": ids[1:]}).status_code == 409


def test_settings_and_unsafe_links(client, admin):
    site = client.get("/content").json()["settings"]["site"]
    ok = client.put("/admin/settings/site", headers=admin, json={**site, "announcement": "Hello"})
    assert ok.status_code == 200
    assert client.get("/content").json()["settings"]["site"]["announcement"] == "Hello"
    for bad in ("javascript:alert(1)", "//evil.example"):
        r = client.put("/admin/settings/site", headers=admin, json={**site, "announcement_link": bad})
        assert r.status_code == 422


ENQUIRY = {"name": "Asha", "email": "asha@example.com", "phone": "+1 (214) 555-0100", "message": "Hi"}


def test_enquiry_flow(client, admin, editor):
    assert client.post("/enquiry", json=ENQUIRY).status_code == 201
    assert client.post("/enquiry", json={**ENQUIRY, "website": "spam"}).status_code == 201
    page = client.get("/admin/enquiries?status=New", headers=editor).json()
    assert page["total"] == 1  # the honeypot one was dropped
    url = f"/admin/enquiries/{page['items'][0]['id']}"
    r = client.put(url, headers=editor, json={"status": "Contacted", "notes": "Called"})
    assert r.json()["status"] == "Contacted"
    assert client.delete(url, headers=editor).status_code == 403
    assert client.delete(url, headers=admin).status_code == 204


def test_enquiry_rate_limit(client):
    codes = [client.post("/enquiry", json={**ENQUIRY, "website": "x"}).status_code for _ in range(6)]
    assert codes == [201] * 5 + [429]


def test_image_upload(client, admin):
    buf = io.BytesIO()
    Image.new("RGB", (3000, 1000), "blue").save(buf, "PNG")
    r = client.post("/admin/media", headers=admin, files={"file": ("a.png", buf.getvalue())})
    assert r.status_code == 201
    got = client.get(r.json()["url"])
    assert Image.open(io.BytesIO(got.content)).size == (1600, 533)
    bad = client.post("/admin/media", headers=admin, files={"file": ("a.png", b"<svg onload=alert(1)>")})
    assert bad.status_code == 415


def test_cannot_delete_self(client, admin):
    me = client.get("/admin/me", headers=admin).json()
    assert client.delete(f"/admin/users/{me['id']}", headers=admin).status_code == 400


def test_server_error_keeps_cors_headers(client, monkeypatch):
    monkeypatch.setattr(main.content, "get", lambda: 1 / 0)
    r = client.get("/content", headers={"Origin": "http://localhost:5173"})
    assert r.status_code == 500
    assert r.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_settings_saved_before_a_field_existed_still_load(client, admin):
    saved = main.store.settings()["headings"]
    old = {k: v for k, v in saved.items() if not k.startswith(("steps_", "band_"))}
    main.store.save_setting("headings", old)
    main.content.changed()
    assert client.get("/content").json()["settings"]["headings"]["steps_title"] == "How it works"
    assert "band_title" in client.get("/admin/settings", headers=admin).json()["headings"]
    main.store.save_setting("headings", saved)
    main.content.changed()


def test_summary_counts_and_recent(client, editor, admin):
    before = client.get("/admin/summary", headers=editor).json()
    client.post("/enquiry", json={**ENQUIRY, "name": "Newest"})
    after = client.get("/admin/summary", headers=editor).json()
    assert after["enquiries"]["New"] == before["enquiries"]["New"] + 1
    assert after["recent"][0]["name"] == "Newest"
    client.delete(f"/admin/enquiries/{after['recent'][0]['id']}", headers=admin)


def test_keep_alive_reads_the_database_every_time(client, monkeypatch):
    calls = []
    real = main.store.list
    monkeypatch.setattr(main.store, "list", lambda *a, **k: calls.append(a) or real(*a, **k))
    for _ in range(2):
        r = client.get("/keep-alive")
        assert r.status_code == 200 and len(r.json()["plans"]) == 4
    assert len(calls) == 2
    assert client.head("/keep-alive").status_code == 200

    def broken(*a, **k):
        raise RuntimeError("down")
    monkeypatch.setattr(main.store, "list", broken)
    assert client.get("/keep-alive").status_code == 503
