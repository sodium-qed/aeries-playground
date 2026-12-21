"""Exercise the installable userscript and local companion with fictional pages only.

Run with Python Playwright and its Chromium, or set PLAYWRIGHT_CHROMIUM_EXECUTABLE.
"""
import html
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, urlparse

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://mvla.aeries.net'
HOME = ORIGIN + '/student/Home'
DETAILS = ORIGIN + '/student/GradebookDetails.aspx'
TITLES = ['1 - Example Algebra - Fall', '1 - Example Algebra - Spring', '2 - Empty Studio - Fall']
BOOKS = [('11', 'F'), ('11', 'S'), ('12', 'F')]
PASSWORD = 'invented offline test passphrase'
ITEM = 'Lab <img src=x onerror=alert(1)> & notes'


def identity(person='90001'):
    return ''.join(f'<input type="hidden" id="ctl00_{key}" value="{value}">'
                   for key, value in [('SC', '99'), ('SN', '90002'), ('PID', person)])


def details(index, person, filtered=False, shared_route=False):
    options = ''.join(f'<option value="{num}_{term}_0_99" {"selected" if i == index else ""}>{TITLES[i]}</option>'
                      for i, (num, term) in enumerate(BOOKS))
    if shared_route:
        options += '<option value="11_F_1_99">Separate section using the same link</option>'
    names = ['Assignment #', 'Assignment', 'Category', 'Score', 'Grade', 'Due Date', 'Complete', 'Grading Complete']
    assignments = [] if index == 2 else [(ITEM, '0 / 10', '0%'), ('Excused item', '(8 / 10)', ''),
                                         ('Pending item', '', ''), ('Marked work', '4', '4 Avg.')]
    rows = []
    for n, (title, score, grade) in enumerate(assignments, 1):
        rows.append(f'<tr class="assignment-info"><td>{n}<div class="assignment-details">PRIVATE COMMENT</div></td>'
                    f'<td>{html.escape(title)}</td><td>Practice</td><td id="r{n}_tdScore">{score}</td>'
                    f'<td id="r{n}_tdPerc">{grade}</td><td>12/01/2026</td><td>3 / 4</td><td>No</td></tr>')
    def total(i, label):
        return f'<tr id="a_DataSummary_{i}_trSummary">' + ''.join(
            f'<td id="sum{i}_{key}">{value}</td>' for key, value in
            [('tdDESC', label), ('tdPctOfGrade', '100%'), ('tdPTS', '220'), ('tdMX', '250'),
             ('tdPCT', '88%'), ('tdMK', 'B+')]) + '</tr>'
    return ('<!doctype html><html><body>' + identity(person) + '<select id="main_dlGN">' + options +
            '</select><input type="checkbox" id="form_chkMissingAssignmentOnly" ' +
            ('checked' if filtered else '') + '><table class="GradebookDetailsTable"><thead><tr>' +
            ''.join(f'<th>{h}</th>' for h in names) + '</tr></thead><tbody>' + ''.join(rows) +
            '</tbody></table><table>' + total(1, 'Practice') + total(2, 'Total') + '</table>'
            '<img src="https://assets.example.invalid/private.png"><script>window.inertSentinel = true</script></body></html>')


def test_browser():
    with TemporaryDirectory() as folder, sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),
                                             args=['--no-sandbox', '--host-resolver-rules=MAP * ~NOTFOUND'], headless=True)
        portal = browser.new_context(accept_downloads=True)
        page = portal.new_page()
        requests, errors, backups = [], [], {}
        state = {'mode': 'full'}
        homepage = ('<!doctype html><html><body>' + identity() + '<form><section class="classSummaryContainer">'
                    '<div class="classesSection"></div></section><a href="GradebookDetails.aspx">Gradebook Details</a>'
                    '<div>Recent assignment only · NEVER EXPORT RECENT FEED</div></form></body></html>')
        def route(request_route):
            request = request_route.request
            url = urlparse(request.url)
            requests.append((request.method, url.path, request.post_data))
            if request.url == HOME:
                return request_route.fulfill(content_type='text/html', body=homepage)
            if url.netloc != 'mvla.aeries.net':
                return request_route.abort()
            index = 0
            if url.path.endswith('RedirectToGradebook'):
                query = parse_qs(url.query)
                index = BOOKS.index((query['GradebookNumber'][0], query['Term'][0]))
                assert query['SC'] == ['99']
                if index == 1 and state['mode'] == 'unavailable':
                    return request_route.fulfill(status=403)
                if index == 1 and state['mode'] == 'login':
                    return request_route.fulfill(status=401)
                if index == 1 and state['mode'] == 'login-page':
                    return request_route.fulfill(content_type='text/html', body='<form>Sign in</form>')
                if index == 1 and state['mode'] == 'wrong-course':
                    index = 0
            if url.path.endswith('/Login'):
                return request_route.fulfill(content_type='text/html', body='<p>Login</p>')
            assert url.path.endswith(('GradebookDetails.aspx', 'RedirectToGradebook'))
            person = '99999' if index == 1 and state['mode'] == 'different-student' else '90001'
            return request_route.fulfill(content_type='text/html', body=details(index, person, state['mode'] == 'filtered',
                                                                                state['mode'] == 'shared-route'))
        portal.route('**/*', route)
        page.on('pageerror', lambda err: errors.append(str(err)))
        page.goto(HOME)
        page.evaluate('window.GM_getValue = (k,f) => f; window.GM_setValue = () => {}; window.GM_registerMenuCommand = () => {}')
        page.add_script_tag(path=str(ROOT / 'aeries-playground.user.js'))
        entry = page.get_by_role('button', name='Save all scores locally')
        expect(entry).to_have_count(1)
        assert len(requests) == 1
        def prepare(mode):
            state['mode'] = mode
            entry.click()
            page.get_by_label('Backup password', exact=True).fill(PASSWORD)
            page.get_by_label('Confirm backup password').fill(PASSWORD)
            page.get_by_role('button', name='Prepare encrypted backup').click()
        def save(name, partial=False):
            link = page.get_by_role('link', name='Download partial encrypted backup' if partial else 'Download encrypted backup')
            expect(link).to_be_visible(timeout=10000)
            with page.expect_download() as download:
                link.click()
            path = Path(folder) / (name + '.aeries')
            download.value.save_as(path)
            page.get_by_role('button', name='Close', exact=True).click()
            return path
        prepare('full')
        full = save('full')
        prepare('full')
        again = save('again')
        assert full.read_bytes()[:8] == b'APGS0001'
        assert full.read_bytes()[8:36] != again.read_bytes()[8:36]
        for needle in [b'Example Algebra', b'90001', ITEM.encode(), PASSWORD.encode()]:
            assert needle not in full.read_bytes()
        for mode in ['unavailable', 'wrong-course']:
            prepare(mode)
            expect(page.locator('[data-ap-owned="backup"] [role="status"]')).to_contain_text('2 of 3', timeout=10000)
            backups[mode] = save(mode, partial=True)
        prepare('shared-route')
        expect(page.locator('[data-ap-owned="backup"] [role="status"]')).to_contain_text('3 of 4', timeout=10000)
        save('shared-route', partial=True)
        for mode, message in [('different-student', 'student could not be verified'), ('login', 'left the signed-in gradebook'),
                              ('login-page', 'student could not be verified'),
                              ('filtered', 'No complete gradebooks')]:
            prepare(mode)
            expect(page.locator('[data-ap-owned="backup"] [role="status"]')).to_contain_text(message, timeout=10000)
            expect(page.get_by_role('link', name='Download encrypted backup')).to_have_count(0)
            page.get_by_role('button', name='Close', exact=True).click()
        page.evaluate("""() => {
          document.querySelector('.classesSection').innerHTML =
            '<div class="Card"><a class="TextHeading" href="Widgets/ClassSummary/RedirectToGradebook?GradebookNumber=11&amp;Term=F&amp;SC=99">Example Algebra</a>' +
            '<div class="RightSide"><div class="Grade">A− <span>(94%)</span></div></div></div>';
        }""")
        prepare('filtered')
        expect(page.locator('[data-ap-owned="backup"] [role="status"]')).to_contain_text('0 of 3', timeout=10000)
        backups['dashboard-only'] = save('dashboard-only', partial=True)
        assert not page.evaluate('Boolean(window.inertSentinel)')
        assert not [r for r in requests if r[0] != 'GET' or r[2] or 'private.png' in r[1]]
        assert not errors, errors
        state['mode'] = 'full'
        page.goto(DETAILS)
        page.evaluate('window.GM_getValue = (k,f) => f; window.GM_setValue = () => {}; window.GM_registerMenuCommand = () => {}')
        page.add_script_tag(path=str(ROOT / 'aeries-playground.user.js'))
        page.locator('#r1_tdScore').evaluate("cell => cell.textContent = '99999 hypothetical'")
        prepare('full')
        backups['from-details'] = save('from-details')
        portal.close()

        offline = browser.new_context(offline=True, viewport={'width': 900, 'height': 760})
        viewer = offline.new_page()
        external, errors = [], []
        viewer.on('request', lambda r: external.append(r.url) if not r.url.startswith('file:') else None)
        viewer.on('pageerror', lambda e: errors.append(str(e)))
        viewer.goto((ROOT / 'aeries-offline-viewer.html').as_uri())
        def unlock(path, password=PASSWORD):
            viewer.get_by_label('Encrypted score file').set_input_files(str(path))
            viewer.get_by_label('Backup password').fill(password)
            viewer.get_by_role('button', name='Open gradebook').click()
        unlock(full, 'wrong passphrase')
        expect(viewer.get_by_role('status')).to_contain_text('Incorrect backup password', timeout=10000)
        expect(viewer.locator('#courses')).to_be_empty()
        corrupt = Path(folder) / 'corrupt.aeries'
        damaged = bytearray(full.read_bytes()); damaged[-1] ^= 1
        corrupt.write_bytes(damaged)
        unlock(corrupt)
        expect(viewer.get_by_role('status')).to_contain_text('damaged', timeout=10000)
        unlock(full)
        expect(viewer.locator('.course')).to_have_count(3, timeout=10000)
        viewer.locator('.course').first.click()
        for label in [ITEM, '0 / 10', '(8 / 10)', 'Pending item', '4 Avg.', '220', '250', 'B+']:
            expect(viewer.locator('#details')).to_contain_text(label)
        expect(viewer.locator('#details')).not_to_contain_text('PRIVATE COMMENT')
        expect(viewer.locator('#details img')).to_have_count(0)
        viewer.get_by_role('button', name='All courses').click()
        viewer.set_viewport_size({'width': 375, 'height': 720})
        viewer.locator('.course').last.click()
        expect(viewer.locator('#assignments')).to_contain_text('No assignments were listed')
        viewer.get_by_role('button', name='Lock gradebook').click()
        assert TITLES[0] not in viewer.locator('body').text_content()
        unlock(backups['dashboard-only'])
        expect(viewer.locator('.summary-only')).to_have_count(3, timeout=10000)
        expect(viewer.locator('#courses')).to_contain_text('94%')
        viewer.get_by_role('button', name='Lock gradebook').click()
        unlock(backups['from-details'])
        expect(viewer.locator('.course')).to_have_count(3, timeout=10000)
        viewer.locator('.course').first.click()
        expect(viewer.locator('#details')).to_contain_text('0 / 10')
        expect(viewer.locator('#details')).not_to_contain_text('99999 hypothetical')
        viewer.get_by_role('button', name='Lock gradebook').click()
        unlock(backups['unavailable'])
        expect(viewer.locator('#missing')).to_contain_text(TITLES[1], timeout=10000)
        assert viewer.evaluate('localStorage.length') == 0
        viewer.clock.install()
        viewer.locator('.course').first.click()
        viewer.clock.fast_forward(601000)
        expect(viewer.locator('#gate')).to_be_visible()
        assert not external and not errors, (external, errors)
        browser.close()
        print('Passed signed-in export, encrypted file, partial and rejected exports, offline viewing, locking and mobile checks.')


if __name__ == '__main__':
    test_browser()
