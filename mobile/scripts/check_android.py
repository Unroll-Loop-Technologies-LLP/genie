"""Exercise the signed release on a disposable Android emulator using only sample data."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET

PACKAGE = 'com.unrollloop.genie'

def adb(*args):
    return subprocess.check_output(['adb', *args], timeout=25, text=True).strip()

def screen():
    adb('shell','uiautomator','dump','/sdcard/genie.xml')
    return ET.fromstring(adb('exec-out','cat','/sdcard/genie.xml'))

def find(label, tap=False, scroll=False, seconds=55):
    end = time.monotonic()+seconds
    visible = []
    while time.monotonic()<end:
        time.sleep(1)
        try:
            tree=screen()
        except (ET.ParseError,subprocess.CalledProcessError):
            continue
        visible=[]
        for n in tree.iter('node'):
            for attr in ['content-desc','text']:
                text=n.get(attr,'')
                if text:
                    visible.append(text[:100])
                if label==text or (not tap and label in text):
                    left,top,right,bottom=map(int,re.findall(r'\d+',n.get('bounds')))
                    if tap:
                        adb('shell','input','tap',str((left+right)//2),str((top+bottom)//2))
                    print('Verified',label,flush=True)
                    return
        if scroll:
            adb('shell','input','swipe','500','1650','500','700','500')
    print('Last emulator screen',visible[:28])
    print(adb('logcat','-d','-t','50','AndroidRuntime:E','ReactNativeJS:E','*:S')[-1800:])
    raise AssertionError('Missing '+label)

def start():
    adb('shell','am','force-stop',PACKAGE)
    adb('shell','am','start','-W','-n',PACKAGE+'/.MainActivity')
    find('Profile',tap=True)
    find('Privacy & backup',tap=True,scroll=True)

start()
find('Sync now',tap=True)
find('Confirm encrypted sync',tap=True)
find('Sync verified',seconds=110)
start()
find('Review synced copy',tap=True)
find('Verified ',seconds=95)
find('Cancel',tap=True)
find('Remove synced copy',tap=True,scroll=True)
find('Confirm removal',tap=True)
find('Synced copy removed',seconds=90)
