"""Exercise the signed release on a disposable Android emulator using only sample data."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET

PACKAGE = 'com.unrollloop.genie'


def adb(*args):
    # Never issue these destructive test actions on an attached physical phone.
    return subprocess.check_output(['adb', '-e', *args], timeout=25, text=True).strip()


def screen():
    adb('shell', 'uiautomator', 'dump', '/sdcard/genie.xml')
    return ET.fromstring(adb('exec-out', 'cat', '/sdcard/genie.xml'))


def centre(node):
    match = re.fullmatch(r'\[(\d+),(\d+)\]\[(\d+),(\d+)\]', node.get('bounds', ''))
    if not match or node.get('enabled') == 'false':
        return None
    left, top, right, bottom = map(int, match.groups())
    if left >= right or top >= bottom:
        return None
    return str((left + right) // 2), str((top + bottom) // 2)


def launcher_dialog(tree):
    # On a cold CI emulator the stock launcher may time out during first boot.
    # Only handle this specific Android dialog. Never dismiss a Genie crash or ANR.
    system = [n for n in tree.iter('node') if n.get('package') == 'android']
    if not any(n.get('text', '').replace('’', "'") == "Pixel Launcher isn't responding"
               for n in system):
        return None
    for node in system:
        if node.get('text') == 'Wait' and node.get('resource-id') in ('android:id/aerr_wait', '', None):
            return centre(node)
    return None


def find(label, tap=False, scroll=False, seconds=55):
    end = time.monotonic() + seconds
    retries = 0
    while time.monotonic() < end:
        time.sleep(1)
        try:
            tree = screen()
        except (ET.ParseError, subprocess.CalledProcessError, subprocess.TimeoutExpired):
            continue
        dialog = launcher_dialog(tree)
        if dialog:
            if retries >= 2:
                raise AssertionError('Emulator launcher still unresponsive before ' + label)
            retries += 1
            print('Waiting for Pixel Launcher after cold boot', flush=True)
            adb('shell', 'input', 'tap', *dialog)
            time.sleep(3)
            if label == 'Profile':
                launch()
            continue
        in_app = False
        if label == 'Profile' and tap:
            skip_point = None
            for node in tree.iter('node'):
                if node.get('package') != PACKAGE:
                    continue
                in_app = True
                for attr in ('content-desc', 'text'):
                    if node.get(attr, '') in ('Skip', 'Skip →'):
                        skip_point = centre(node)
                        break
                if skip_point:
                    break
            if skip_point:
                adb('shell', 'input', 'tap', *skip_point)
                print('Dismissed onboarding', flush=True)
                continue
        for node in tree.iter('node'):
            if node.get('package') != PACKAGE:
                continue
            in_app = True
            for attr in ('content-desc', 'text'):
                value = node.get(attr, '')
                if label == value or (not tap and label in value):
                    if tap:
                        point = centre(node)
                        if not point:
                            continue
                        adb('shell', 'input', 'tap', *point)
                    print('Verified', label, flush=True)
                    return
        if scroll and in_app:
            adb('shell', 'input', 'swipe', '500', '1650', '500', '700', '500')
    # Never dump an entire app screen, account details or logs into a public workflow.
    raise AssertionError('Missing ' + label)


def launch():
    adb('shell', 'am', 'start', '-W', '-n', PACKAGE + '/.MainActivity')


def start():
    adb('shell', 'am', 'force-stop', PACKAGE)
    launch()
    find('Profile', tap=True, seconds=90)
    find('Privacy & backup', tap=True, scroll=True)


def main():
    start()
    find('Sync now', tap=True, scroll=True)
    find('Confirm encrypted sync', tap=True, scroll=True)
    find('Sync verified', seconds=110)
    start()
    find('Review synced copy', tap=True, scroll=True)
    find('Verified ', seconds=95)
    find('Cancel', tap=True)
    find('Remove synced copy', tap=True, scroll=True)
    find('Confirm removal', tap=True, scroll=True)
    find('Synced copy removed', seconds=90)


if __name__ == '__main__':
    main()
