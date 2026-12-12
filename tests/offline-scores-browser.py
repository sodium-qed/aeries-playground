"""Exercise the installable userscript and local companion with fictional pages only.

Run with Python Playwright and its Chromium, or set PLAYWRIGHT_CHROMIUM_EXECUTABLE.
"""
import html
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import parse_qs, quote, urlparse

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
                                         ('Pending item', '', ''), ('Marked work', '4', '4 Avg.') if index == 1 else ('Marked work', '180 / 190', '94.74%')]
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


def dashboard():
    # The Classes widget is filled after the initial page arrives.
    links = ['ChangeStudent.aspx?SC=99&SN=90002&ReturnPage=' +
             quote(f'Widgets/ClassSummary/RedirectToGradebook?GradebookNumber={num}&amp;Term={term}&amp;SC=99', safe='')
             for num, term in BOOKS]
    labels = [{'STUSC': '99', 'STUSN': '90002', 'Section': 'Classes', 'Title': 'Empty Studio',
               'Details': '90001^^^B11^A^97.2%^Example, E', 'PageURL': links[2]},
              {'Section': 'Contacts', 'Title': 'PRIVATE CONTACT', 'Details': 'PRIVATE PHONE'}]
    cards = []
    for index, course, mark, pct in [(2, 'Studio Arts', 'A', '97.2%'), (0, 'Example Algebra', 'A+', '98.9%')]:
        website = '<div class="VisitWebsite">Website: <a href="https://example.invalid">Visit Website</a></div>' if not index else ''
        cards.append('<div class="Card"><div class="RightSide ac"><span class="TextSubHeading">Grade</span>'
                     f'<div class="Grade">{mark}<span>({pct})</span></div></div>'
                     f'<a class="TextHeading" href="{html.escape(links[index])}">{course}</a>Example, E'
                     '<span class="TextSubSection">B11</span><div class="footer TextSubSection">'
                     '<div class="RightSide">- - - - -</div>Missing Assignments 0</div>' + website +
                     '<div class="ClassLastUpdated">Oct 30</div></div>')
    cards.append(cards[1].replace('SN=90002', 'SN=90099').replace('Example Algebra','Different student'))
    return ("""<!doctype html><html><head><style>
    #AeriesFullPageTop{height:72px;background:#fefefe}
    #AeriesFullPageNav{width:202px;background:#213c5d}
    body{margin:0}#AeriesFullPageContent{padding-left:29px}
    .grid{display:flex;gap:23px;align-items:start}#iParentCalendar{width:180px}
    .classesSection{display:flex;flex-wrap:wrap}
    .Card{color:#526888;font-size:15px;line-height:21px;box-sizing:border-box;background:#fbfcfd;border:1px solid #bcc8da;
      width:370px;margin:20px;border-radius:6px;padding:10px}
    .TextHeading{font-size:18px;line-height:24px}
    .TextSubSection,.TextSubHeading{color:#96a0af}
    .Grade{font-size:25px;line-height:23px}.Grade span{font-size:12px;line-height:17px}
    </style></head><body>""" + identity() + """
    <div id="AeriesFullPageTop"><a id="AeriesTextLogo"><div class="icon-aeries">
    <img width="35" height="35" src="images/icon-brandmark.svg"></div></a>
    <div id="StudentNameDropDown"><div class="StudentProfileImage"><img width="40" height="40" src="StuPic.ashx?ID=90001"></div>
    <div class="StudentName">Example Student</div><label class="SchoolName">Sample School - Grade 9</label></div></div>
    <div id="AeriesFullPageNav"><a href="GradebookDetails.aspx">Gradebook Details</a></div>
    <div id="AeriesFullPageContent"><span id="main_lblWelcome">Welcome to the Aeries Portal for Example</span>
    <div class="WidgetsHolder"><div class="grid"><section id="iClasses"><div class="item-content" style="width:900px">
    <div id="divClass"><div class="CatHeader widget-head"><div class="widget-title">Classes</div></div>
    <div class="classesSection"></div></div></div></section>
    <section id="iParentCalendar"><div class="widget-title">Calendar</div></section></div></div></div>
    <script>var RecentData = """ + json.dumps(labels) + """;</script></body></html>""", ''.join(cards))


def native_details():
    page = details(0, '90001')
    header = ['#', 'Description', 'Category', 'Score', '#&nbsp;Correct', '%', 'Comment',
              'Date Completed', 'Due Date', 'Grading Complete', 'Documents']
    return (page[:page.index('<thead>')] + '<thead><tr>' + ''.join(f'<th>{h}</th>' for h in header) +
            """</tr></thead><tbody><tr class="CardView"><td colspan="11">
            <div id="row1_scoreData"><div class="ScoreCard">18 / 20</div></div></td></tr>
            <tr class="assignment-info"><td>1<div class="assignment-details"><div class="assignment-details-inner">
            <span class="details-title">Date Assigned:</span> 11/27/2026 &nbsp;
            <span class="details-title">Due Time:</span> 4:05 PM<div>PRIVATE DESCRIPTION</div></div></div></td>
            <td>Linear equations</td><td><i title="Summative"></i>Practice</td>
            <td id="row1_tdScore"><table><tr><td>18</td><td>&nbsp;/&nbsp;</td><td>20</td></tr></table></td>
            <td id="row1_tdCorrect">9 / 10</td><td id="row1_tdPerc">90%</td><td>PRIVATE COMMENT</td>
            <td>11/30/2026</td><td>12/01/2026</td><td>Yes</td><td>PRIVATE DOCUMENT</td></tr>
            <tr class="assignment-info"><td>2</td><td>Graph practice</td><td>Practice</td>
            <td id="row2_tdScore" class="missing-score"> / 5</td><td id="row2_tdCorrect"></td><td id="row2_tdPerc"></td>
            <td></td><td></td><td>12/02/2026</td><td>No</td><td></td></tr>
            </tbody></table><span id="example_lblTeacherName">Example, Erin</span>""" + page[page.index('<table><tr id="a_DataSummary'):])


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
        native_home, cards = dashboard()
        def route(request_route):
            request = request_route.request
            url = urlparse(request.url)
            requests.append((request.method, url.path, request.post_data))
            if request.url == ORIGIN + '/student/Dashboard.aspx':
                return request_route.fulfill(content_type='text/html', body=native_home)
            if url.path.endswith(('icon-brandmark.svg', 'StuPic.ashx')):
                return request_route.fulfill(content_type='image/svg+xml',
                    body='<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="18" fill="#335c88"/></svg>')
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
            if not index and state['mode'] == 'native':
                return request_route.fulfill(content_type='text/html', body=native_details())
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
        def prepare(mode, profile=False, delayed=False):
            state['mode'] = mode
            entry.click()
            page.get_by_label('Backup password', exact=True).fill(PASSWORD)
            page.get_by_label('Confirm backup password').fill(PASSWORD)
            if profile:
                page.get_by_label('Include my student name', exact=False).check()
            if delayed:
                page.evaluate('cards => setTimeout(() => document.querySelector(".classesSection").innerHTML = cards, 175)', cards)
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
        page.evaluate("""() => {
          const key='url:/student/widgets/classsummary/redirecttogradebook?gradebooknumber=11&sc=99&term=F';
          const profile={courses:{[key]:{title:'Example Algebra',nickname:'Archive Algebra',gpaWeighted:true}}};
          window.GM_getValue=()=>({version:1,settings:{numericGrades:true,year:'2026'},
            profiles:{'p:["","2026"]':profile},defaultsRevision:2,blankIconsRevision:1});
          window.GM_setValue=()=>{};window.GM_registerMenuCommand=()=>{};
          const top=document.createElement('header');top.id='AeriesFullPageTop';
          top.style.backgroundColor='rgb(219, 238, 241)';document.body.prepend(top);
        }""")
        page.add_script_tag(path=str(ROOT / 'aeries-playground.user.js'))
        page.locator('#r1_tdScore').evaluate("cell => cell.textContent = '99999 hypothetical'")
        prepare('full')
        backups['from-details'] = save('from-details')
        page.goto(ORIGIN + '/student/Dashboard.aspx')
        page.evaluate('window.GM_getValue = (k,f) => f; window.GM_setValue = () => {}; window.GM_registerMenuCommand = () => {}')
        page.add_script_tag(path=str(ROOT / 'aeries-playground.user.js'))
        prepare('native', delayed=True)
        backups['native'] = save('native')
        page.evaluate('''() => {
          const extra = document.createElement('div');
          extra.className='Card';
          extra.innerHTML = '<div class="RightSide"><div class="Grade"></div></div>' +
            '<a class="TextHeading" href="GradebookDetails.aspx">Advisory</a>Example, A<span class="TextSubSection">113</span>';
          document.querySelector('.classesSection .Card').after(extra);
        }''')
        prepare('native', profile=True)
        backups['portrait'] = save('portrait')
        assert not [r for r in requests if 'ChangeStudent' in r[1] or r[0] != 'GET' or r[2]]
        assert not errors, errors
        portal.close()

        offline = browser.new_context(offline=True, viewport={'width': 900, 'height': 760})
        viewer = offline.new_page()
        external, errors = [], []
        viewer.on('request', lambda r: external.append(r.url) if urlparse(r.url).scheme in ('https','http','ws','wss') else None)
        viewer.on('pageerror', lambda e: errors.append(str(e)))
        viewer.goto((ROOT / 'aeries-offline-viewer.html').as_uri())
        def unlock(path, password=PASSWORD):
            viewer.get_by_label('Encrypted score file').set_input_files(str(path))
            viewer.get_by_label('Backup password').fill(password)
            viewer.get_by_role('button', name='Open gradebook').click()
        unlock(full, 'wrong passphrase')
        expect(viewer.get_by_role('status')).to_contain_text('Incorrect backup password', timeout=10000)
        expect(viewer.locator('#session')).to_have_count(0)
        corrupt = Path(folder) / 'corrupt.aeries'
        damaged = bytearray(full.read_bytes()); damaged[-1] ^= 1
        corrupt.write_bytes(damaged)
        unlock(corrupt)
        expect(viewer.get_by_role('status')).to_contain_text('damaged', timeout=10000)
        unlock(full)
        app = viewer.frame_locator('#session')
        expect(app.get_by_role('heading', name='Student Dashboard')).to_be_visible(timeout=10000)
        expect(app.get_by_role('heading', name='Classes')).to_be_visible()
        expect(app.locator('.course')).to_have_count(2)
        expect(app.locator('#ap-overall-card')).to_be_visible()
        app.get_by_label('Term', exact=True).select_option('')
        expect(app.locator('.course')).to_have_count(3)
        app.get_by_role('button', name='Playground settings').click()
        expect(app.get_by_role('tab', name='Courses')).to_be_visible()
        expect(app.get_by_role('checkbox', name='Grade progress bars')).to_be_checked()
        expect(app.get_by_role('button', name='Play KBAR (P)')).to_have_count(0)
        app.get_by_role('button', name='Close Playground').click()
        app.get_by_role('button', name='Grades', exact=True).click()
        app.get_by_role('button', name='Gradebook', exact=True).click()
        app.get_by_label('Gradebook view').select_option('table')
        expect(app.get_by_role('columnheader', name='Current Mark')).to_be_visible()
        app.get_by_role('button', name='Details', exact=True).first.click()
        expect(app.get_by_role('heading', name='Gradebook Details')).to_be_visible()
        for label in [ITEM, '0 / 10', '(8 / 10)', 'Pending item', '180 / 190', '220', '250', 'B+']:
            expect(app.locator('#screen')).to_contain_text(label)
        expect(app.locator('#screen')).not_to_contain_text('PRIVATE COMMENT')
        expect(app.locator('#screen img')).to_have_count(0)
        app.get_by_label('Assignment view').select_option('table')
        expect(app.locator('tr.assignment-info').first).to_be_visible()
        app.get_by_role('button', name='Start grade testing', exact=True).click()
        expect(app.locator('#ap-grade-lab')).to_contain_text('88%')
        row = app.locator('tr.assignment-info').first
        score = row.locator('input[data-field="earned"]').first
        score.fill('10')
        expect(app.locator('#ap-lab-result')).to_contain_text('92%')
        app.get_by_label('Assignment view').select_option('card')
        expect(app.locator('tr.CardView').first).to_be_visible()
        expect(app.locator('#ap-lab-result')).to_contain_text('92%')
        app.get_by_role('button', name='Assignment weight map').click()
        expect(app.get_by_role('tab', name='Weight map')).to_have_attribute('aria-selected', 'true')
        app.get_by_role('button', name='Close Playground').click()
        app.get_by_label('Next gradebook').click()
        expect(app.locator('#assignments')).to_contain_text('4 Avg.')
        app.get_by_label('Next gradebook').click()
        expect(app.locator('#assignments')).to_contain_text('No assignments were listed')
        viewer.set_viewport_size({'width': 375, 'height': 720})
        app.get_by_role('button', name='Toggle navigation').click()
        app.get_by_role('button', name='Dashboard', exact=True).click()
        expect(app.get_by_role('heading', name='Classes')).to_be_visible()
        assert app.locator('body').evaluate('b => b.scrollWidth <= innerWidth + 1')
        app.get_by_role('button', name='Lock gradebook').click()
        expect(viewer.locator('#session')).to_have_count(0)
        unlock(backups['dashboard-only'])
        expect(app.locator('.summary-only')).to_have_count(2, timeout=10000)
        expect(app.locator('#courses')).to_contain_text('94%')
        app.get_by_role('button', name='Lock gradebook').click()
        unlock(backups['from-details'])
        expect(app.locator('#ap-overall-card')).to_have_attribute('aria-label', 'Playground overall score')
        expect(app.locator('.course .TextHeading').first).to_have_attribute('data-ap-label','Archive Algebra')
        assert app.locator('#AeriesFullPageTop').evaluate("n => getComputedStyle(n).backgroundColor") == 'rgb(219, 238, 241)'
        app.locator('.course .TextHeading').first.click()
        expect(app.locator('#assignments')).to_contain_text('0 / 10')
        expect(app.locator('#assignments')).not_to_contain_text('99999 hypothetical')
        app.get_by_role('button', name='Lock gradebook').click()
        viewer.set_viewport_size({'width': 1400, 'height': 950})
        unlock(backups['native'])
        expect(app.locator('#courses .Card')).to_have_count(2)
        expect(app.locator('#courses .TextHeading').first).to_have_text('Studio Arts')
        expect(app.locator('#courses .Grade').first).to_contain_text('(97.2%)')
        expect(app.locator('#courses .footer .count').first).to_have_text('0')
        expect(app.locator('#courses .room').first).to_have_text('B11')
        expect(app.locator('#courses .ClassLastUpdated').first).to_have_text('Oct 30')
        expect(app.locator('#AeriesTextLogo img')).to_be_visible()
        expect(app.locator('.StudentProfileImage img')).to_have_count(0)
        expect(app.locator('.StudentName')).not_to_contain_text('Example Student')
        expect(app.locator('#iParentCalendar')).to_be_visible()
        assert app.locator('#iParentCalendar').evaluate('el=>el.getBoundingClientRect().left - document.getElementById("iClasses").getBoundingClientRect().right') == 23
        app.get_by_role('button', name='Expand or collapse Classes').click()
        expect(app.locator('#courses')).to_be_hidden()
        app.get_by_role('button', name='Expand or collapse Classes').click()
        rects = app.locator('#courses .Card').evaluate_all('cards => cards.map(c => c.getBoundingClientRect().toJSON())')
        assert rects[0]['width'] == 370 and rects[1]['x'] - rects[0]['right'] == 40, rects
        assert app.locator('#AeriesFullPageNav').evaluate('el=>el.offsetWidth') == 202
        assert app.locator('#ap-overall-card').evaluate('el=>el.getBoundingClientRect().bottom <= document.getElementById("iClasses").getBoundingClientRect().top')
        assert app.locator('#courses').evaluate('async el=>{await document.fonts.ready;return [...document.fonts].filter(f=>f.family.includes("Nunito Sans") && f.status==="loaded").length>=2}')
        expect(app.get_by_label('Term', exact=True)).to_have_value('@current')
        app.get_by_label('Term', exact=True).select_option('S')
        expect(app.locator('#courses .Card')).to_have_count(1)
        app.get_by_label('Term', exact=True).select_option('@current')
        expect(app.locator('#courses .Card')).to_have_count(2)
        app.get_by_role('searchbox').fill('Linear equations')
        app.locator('#SearchResults button').first.click()
        expect(app.locator('.CardView .ScoreCard').first).to_have_text('18 / 20')
        expect(app.locator('.CardView').first).to_contain_text('9 / 10')
        expect(app.locator('.CardView').first).to_contain_text('11/27/2026')
        expect(app.locator('.CardView').first).to_contain_text('4:05 PM')
        expect(app.locator('.Filters')).to_contain_text('Example, Erin')
        for text in ['PRIVATE', 'Different student', '90001']:
            expect(app.locator('body')).not_to_contain_text(text)
        app.get_by_label('Assignment view').select_option('table')
        expect(app.locator('tr.assignment-info').first.locator('td').nth(7)).to_have_text('11/30/2026')
        expect(app.locator('tr.assignment-info').first.locator('td').nth(4)).to_have_text('9 / 10')
        app.get_by_role('button', name='Assignment details 1').click()
        expect(app.locator('.assignment-details').first).to_be_visible()
        app.get_by_label('Show only missing assignments').check()
        expect(app.locator('tr.assignment-info')).to_have_count(1)
        expect(app.locator('tr.assignment-info')).to_contain_text('Graph practice')
        app.get_by_role('button', name='Lock gradebook').click()
        unlock(backups['portrait'])
        expect(app.locator('.StudentProfileImage img')).to_be_visible()
        expect(app.locator('#courses .Card')).to_have_count(3)
        expect(app.locator('#courses .TextHeading').nth(1)).to_have_text('Advisory')
        assert app.locator('#courses .TextHeading').nth(1).get_attribute('href') is None
        expect(app.locator('#courses .TextHeading').nth(2)).to_have_text('Example Algebra')
        expect(app.locator('.StudentName')).to_have_text('Example Student')
        expect(app.locator('#page-title')).to_have_text('Welcome to the Aeries Portal for Example')
        assert app.locator('img').evaluate_all('els=>els.every(e=>e.src.startsWith("data:image/png;base64,") && e.naturalWidth>0)')
        app.get_by_role('button', name='Lock gradebook').click()
        unlock(backups['unavailable'])
        expect(app.locator('#missing')).to_contain_text(TITLES[1], timeout=10000)
        assert viewer.evaluate('localStorage.length') == 0
        viewer.clock.install()
        app.locator('.course .TextHeading').first.click()
        viewer.clock.fast_forward(601000)
        expect(viewer.locator('#gate')).to_be_visible()
        expect(viewer.locator('#session')).to_have_count(0)
        assert not external and not errors, (external, errors)
        browser.close()
        print('Passed simulated portal export, encrypted file, partial and rejected exports, offline viewing, locking and mobile checks.')


if __name__ == '__main__':
    test_browser()
