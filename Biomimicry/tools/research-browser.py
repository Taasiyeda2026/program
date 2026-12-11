"""Browser acceptance for meeting 7 using a local PostgREST with synthetic groups."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from urllib.error import HTTPError
from urllib.parse import urlsplit
from urllib.request import Request, urlopen

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[2]
POSTER = Path(os.environ["BIOMIMICRY_POSTER_REPO"])
REST = os.environ.get("BIOMIMICRY_TEST_REST", "http://127.0.0.1:18640")
assert urlsplit(REST).hostname == "127.0.0.1", "Use an isolated local PostgREST only"


class Fixture(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def end_headers(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        super().end_headers()

    def custom(self, content, mime):
        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.end_headers()
        self.wfile.write(content.encode())

    def do_GET(self):
        if self.path.endswith("/js/core/research-config.js"):
            self.custom(f"export const researchWorkspace = {{ enabled: true, posterApp: '{poster}/app/' }};",
                        "text/javascript")
        elif self.path == "/app/cloud-runtime.json":
            self.custom(f'{{"url":"{poster}","publishableKey":"synthetic-key"}}', "application/json")
        else:
            super().do_GET()

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Access-Control-Allow-Headers", "apikey, content-type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def do_POST(self):
        assert self.path.startswith("/rest/v1/rpc/")
        assert not self.headers.get("Referer")
        data = self.rfile.read(int(self.headers["Content-Length"]))
        req = Request(REST + self.path.removeprefix("/rest/v1"), data=data,
                      headers={"Content-Type": "application/json"})
        try:
            response = urlopen(req, timeout=8)
        except HTTPError as error:
            response = error
        self.send_response(response.status)
        self.send_header("Content-Type", "application/json")
        self.end_headers()
        self.wfile.write(response.read())


def serve(directory):
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Fixture, directory=str(directory)))
    Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}"


def login(page, code):
    page.locator('input[name="code"]').fill(code)
    page.locator('button[type="submit"]').click()
    expect(page.locator("[data-questions]")).to_be_visible()


if __name__ == "__main__":
    poster = serve(POSTER)
    catalog = serve(ROOT) + "/Biomimicry/"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH", "/usr/bin/chromium"),
                                             args=["--no-sandbox"])
        a = browser.new_page(viewport={"width": 1280, "height": 900})
        traffic = []
        a.on("request", lambda request: traffic.append(request.url) if "/rpc/" in request.url else None)
        a.goto(catalog + "organism.html?id=shark")
        expect(a.locator(".org-name")).to_be_visible()
        assert not traffic
        a.get_by_role("link", name="חקר הטבע").click()
        expect(a.locator('input[name="code"]')).to_be_visible()
        assert not traffic
        login(a, "123456")
        expect(a.locator('select[name="organism"]')).to_have_value("frog")
        a.locator('select[name="organism"]').select_option("shark")
        expect(a.locator('select[name="organism"] option')).to_have_count(87)
        expect(a.locator("#research-info")).to_be_visible()
        expect(a.locator(".research-step")).to_have_count(5)
        # Legacy invention fields do not determine lesson 7 completion.
        assert a.evaluate("""async () => {
          const {completeResearch} = await import('./js/components/research-questions.js');
          const state = {
            organism: {id: 'shark'}, system: 'movement', selectedIdea: 'a',
            reason: 'test', challenge: 'test', helps: 'test', mechanism: 'test',
            advantage: 'test', principle: 'test', decisionReason: 'test', summary: 'test',
            parts: [{name: 'test', role: 'test'}],
            ideas: [
              {id: 'a', area: 'transportation', problem: 'test', idea: 'test'},
              {id: 'b', area: 'school', problem: 'test', idea: 'test'},
              {id: 'c', area: '', problem: '', idea: ''}
            ]
          };
          return completeResearch(state) &&
            completeResearch({...state, selectedIdea: '', ideas: []}) &&
            !completeResearch({...state, principles: []});
        }""")
        a.locator('textarea[name="reason"]').fill("בדיקת חקר מהמחשב")
        a.locator('input[name="system"][value="movement"]').check()
        a.get_by_role("button", name="הוספת חלק").click()
        a.locator('textarea[name="name"]').fill("סנפיר")
        a.locator('textarea[name="role"]').fill("עוזר לנווט")
        a.locator('input[name="challenges"][value="food"]').check()
        a.locator('input[name="abilities"][value="movement"]').check()
        a.locator('input[name="principles"][value="flow"]').check()
        for field in ["challenges", "abilities", "principles"]:
            a.locator(f'input[name="{field}"][value="other"]').check()
            detail = a.locator(f'textarea[name="{field}Other"]')
            expect(detail).to_be_visible()
            detail.fill("תיאור נוסף")
        expect(a.locator('input[name="system"]:checked')).to_have_count(1)
        expect(a.locator('textarea[name="researchQuestion"], textarea[name="idea"]')).to_have_count(0)
        expect(a.locator(".research-status [role=status]")).to_have_text("נשמר בענן")
        a.reload()
        for field in ["challenges", "abilities", "principles"]:
            expect(a.locator(f'input[name="{field}"]:checked')).to_have_count(2)
            expect(a.locator(f'textarea[name="{field}Other"]')).to_have_value("תיאור נוסף")
        expect(a.locator('textarea[name="reason"]')).to_have_value("בדיקת חקר מהמחשב")

        b = browser.new_page(viewport={"width": 360, "height": 800})
        b.add_init_script("localStorage.setItem('bio-lang', 'ar')")
        b.goto(catalog + "research.html")
        login(b, "١٢٣٤٥٦")
        expect(b.locator("html")).to_have_attribute("lang", "ar")
        expect(b.locator('textarea[name="reason"]')).to_have_value("בדיקת חקר מהמחשב")
        b.get_by_role("tab", name="معلومات من قاعدة البيانات").click()
        expect(b.locator("#research-info")).to_be_visible()
        expect(b.locator("#research-questions")).not_to_be_visible()
        assert b.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
        b.get_by_role("tab", name="أسئلة البحث").click()
        b.locator('textarea[name="reason"]').fill("من الجهاز الآخر")
        expect(b.locator(".research-status [role=status]")).to_have_text("حُفظ في السحابة")

        a.locator('textarea[name="reason"]').fill("שתי עריכות במקביל")
        expect(a.get_by_role("button", name="השוואת תשובות")).to_be_visible()
        a.get_by_role("button", name="השוואת תשובות").click()
        expect(a.locator(".research-versions")).to_contain_text("من الجهاز الآخر")
        a.get_by_role("button", name="טעינת התשובות מהענן").click()
        expect(a.locator('textarea[name="reason"]')).to_have_value("من الجهاز الآخر")
        a.locator('select[name="organism"]').select_option("frog")
        expect(a.locator(".research-review")).to_be_visible()
        expect(a.locator('textarea[name="reason"]')).to_have_value("من الجهاز الآخر")
        expect(a.locator(".research-status [role=status]")).to_have_text("נשמר בענן")

        b.get_by_role("button", name="الخروج من المجموعة").click()
        login(b, "789012")
        expect(b.locator('textarea[name="reason"]')).to_have_value("")
        assert "session" not in a.locator("[data-next]").get_attribute("href")
        print("PASS public browsing, 86 organisms, five research sections, autosave, cross-device restore, two-device conflict, Arabic mobile, and group isolation")
