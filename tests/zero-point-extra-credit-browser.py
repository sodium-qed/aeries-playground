"""Run the zero-point regression against the installable userscript with fictional data."""
import importlib.util
import os
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('backup_fixtures', ROOT / 'tests/offline-scores-browser.py')
fixtures = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fixtures)


def gradebook():
    # The shared backup fixture includes an image GET unrelated to Grade Lab.
    # Remove it so the local-only assertion measures requests from this scenario.
    page = fixtures.details(0, '90001').replace(
        '<img src="https://assets.example.invalid/private.png">', '')
    rows = []
    for n, name, score, percent in [(1, 'Regular work', '80 / 100', '80%'),
                                    (2, 'Bonus poster', '0 / 0', ''),
                                    (3, 'Future final', ' / 100', '')]:
        rows.append(f'<tr class="assignment-info"><td>{n}</td><td>{name}</td><td>Practice</td>'
                    f'<td id="r{n}_tdScore">{score}</td><td id="r{n}_tdPerc">{percent}</td>'
                    '<td>12/01/2026</td><td></td><td>No</td></tr>')
    page = re.sub(r'<tbody>.*?</tbody>', '<tbody>' + ''.join(rows) + '</tbody>', page, count=1)
    for old, new in [('>220<', '>80<'), ('>250<', '>100<'), ('>88%<', '>80%<')]:
        page = page.replace(old, new)
    return page


def test_browser():
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.getenv('PLAYWRIGHT_CHROMIUM_EXECUTABLE'),
                                             args=['--no-sandbox', '--host-resolver-rules=MAP * ~NOTFOUND'])
        page = browser.new_page()
        errors, requests = [], []
        page.on('pageerror', lambda error: errors.append(str(error)))

        def route(request):
            requests.append(request.request.method)
            if request.request.url == fixtures.DETAILS:
                request.fulfill(content_type='text/html', body=gradebook())
            else:
                request.abort()

        page.route('**/*', route)
        page.goto(fixtures.DETAILS)
        page.evaluate('window.GM_getValue=(k,f)=>f;window.GM_setValue=()=>{};window.GM_registerMenuCommand=()=>{}')
        page.add_script_tag(path=str(ROOT / 'aeries-playground.user.js'))
        page.locator('#ap-lab-toggle').click()
        expect(page.locator('#ap-lab-result')).to_contain_text('80%')
        bonus = page.get_by_label('Hypothetical score for Bonus poster', exact=True)
        bonus.fill('2')
        expect(page.locator('#ap-lab-result')).to_contain_text('82%')
        expect(page.get_by_label('Score total for Bonus poster', exact=True)).to_have_value('0')
        expect(page.get_by_label('Hypothetical score percentage for Bonus poster', exact=True)).to_be_disabled()
        page.locator('#ap-lab-target-assignment').select_option(label='Bonus poster · Practice · row 2')
        page.locator('#ap-lab-target-value').fill('90')
        page.locator('#ap-lab-target-max').fill('20')
        page.locator('#ap-lab-target-step').fill('1')
        page.locator('#ap-lab-target-solve').click()
        expect(page.locator('#ap-lab-target-output')).to_contain_text('score needed: 10 / 0')
        page.locator('#ap-lab-target-apply').click()
        expect(page.locator('#ap-lab-result')).to_contain_text('90%')
        page.get_by_label('Use score range for Bonus poster', exact=True).check()
        page.get_by_label('Lower bound in points for Bonus poster', exact=True).fill('0')
        page.get_by_label('Upper bound in points for Bonus poster', exact=True).fill('20')
        expect(page.locator('#ap-lab-result')).to_contain_text('80%')
        expect(page.locator('#ap-lab-result')).to_contain_text('100%')
        page.get_by_label('Use score range for Bonus poster', exact=True).uncheck()
        page.locator('#ap-lab-toggle').click()
        assert page.locator('#r2_tdScore').inner_text().strip() == '0 / 0'
        assert not errors, errors
        assert requests == ['GET'], requests
        browser.close()
        print('Chromium: neutral 0/0, earned-only edits, target/apply, ranges, reset and local-only requests passed.')


if __name__ == '__main__':
    test_browser()
