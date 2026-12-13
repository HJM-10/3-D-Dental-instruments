"""Run only with the disposable CI service started by verify.yml."""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

if os.getenv("DNF_CI_BROWSER") != "1":
    raise SystemExit("This test expects the empty CI database.")

base = "http://127.0.0.1:8000"
password = "demo-integration-123"
owner = "owner@example.com"
buyer = "buyer@example.com"
errors = []


def login(browser, email, product_id):
    page = browser.new_page(viewport={"width": 1480, "height": 960})
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(base + "/login", wait_until="domcontentloaded")
    page.locator("#auth-email").fill(email)
    page.locator("#auth-password").fill(password)
    page.locator("#auth-submit-btn").click()
    page.wait_for_url("**/dashboard")
    page.goto(f"{base}/customize/{product_id}", wait_until="domcontentloaded")
    return page


def glb(response):
    return response.url.endswith(".glb") and response.ok


with sync_playwright() as pw:
    api = pw.request.new_context(base_url=base + "/api/", fail_on_status_code=True)
    token = api.post("auth/login", data={"email": owner, "password": password}).json()["access_token"]
    headers = {"Authorization": "Bearer " + token}
    uid = api.post("auth/signup", data={"name": "Buyer", "email": buyer, "password": password}).json()["id"]
    api.put(f"users/{uid}/approve", headers=headers)
    product = api.post("products/", headers=headers, data={
        "name": "CI instrument", "base_price": 20, "configurable": True, "stock_amount": 2,
    }).json()["id"]
    browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    admin = login(browser, owner, product)
    field = '[data-input-id="Cube::GeometryNodes::Socket_4"]'
    with admin.expect_response(glb, timeout=240000) as initial:
        admin.locator('input[type="file"]').first.set_input_files(Path("templates/1/model.blend"))
        expect(admin.get_by_text("77 inputs detected", exact=False)).to_be_visible(timeout=90000)
    admin.locator(field).get_by_role("button", name="Show").click()
    with admin.expect_response(lambda r: r.request.method == "PUT" and r.url.endswith("/schema")) as saved:
        admin.get_by_role("button", name="Update Model & Save Defaults").click()
    assert saved.value.ok
    customer = login(browser, buyer, product)
    expect(customer.locator(field)).to_be_visible()
    expect(customer.locator("[data-input-id]")).to_have_count(1)
    expect(customer.locator("canvas")).to_be_visible()
    with customer.expect_response(lambda r: glb(r) and r.url != initial.value.url, timeout=240000):
        customer.locator(field).locator("input").fill("0.0038")
        customer.get_by_role("button", name="Preview instrument").click()
    expect(customer.get_by_text("3D Render Error")).to_have_count(0)
    assert not errors, errors
    print("Browser upload, saved visibility and changed preview passed")
    browser.close()
