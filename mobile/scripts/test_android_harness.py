"""Offline checks for the CI emulator driver. No connected device required."""
import unittest
from unittest.mock import call, patch
import xml.etree.ElementTree as ET

import check_android as driver


def screen(*labels, package=driver.PACKAGE):
    tree = ET.Element('hierarchy')
    for label in labels:
        ET.SubElement(tree, 'node', text=label, package=package, bounds='[10,20][100,120]')
    return tree


def blocked(name='Pixel Launcher'):
    tree = screen(name + " isn't responding", 'Close app', 'Wait', package='android')
    tree[-1].set('resource-id', 'android:id/aerr_wait')
    return tree


class AndroidHarness(unittest.TestCase):
    def test_only_emulator_targeted(self):
        with patch.object(driver.subprocess, 'check_output', return_value='ok') as command:
            driver.adb('shell', 'input', 'tap', '1', '2')
            self.assertEqual(command.call_args.args[0][:2], ['adb', '-e'])

    def test_only_system_launcher_wait_is_actionable(self):
        self.assertEqual(driver.launcher_dialog(blocked()), ('55', '70'))
        self.assertIsNone(driver.launcher_dialog(blocked('Genie')))
        self.assertIsNone(driver.launcher_dialog(screen("Pixel Launcher isn't responding", 'Wait')))
        tree = blocked()
        tree[-1].set('resource-id', 'android:id/aerr_close')
        self.assertIsNone(driver.launcher_dialog(tree))
        tree = blocked()
        tree[-1].set('bounds', '[0,0][0,0]')
        self.assertIsNone(driver.launcher_dialog(tree))

    def test_launcher_recovery_keeps_the_entire_sync_gate(self):
        labels = [
            'Profile', 'Privacy & backup', 'Sync now', 'Confirm encrypted sync', 'Sync verified',
            'Profile', 'Privacy & backup', 'Review synced copy', 'Verified 12 items',
            'Cancel', 'Remove synced copy', 'Confirm removal', 'Synced copy removed',
        ]
        views = [blocked(), screen('Profile', package='other.app'), *(screen(s) for s in labels)]
        with patch.object(driver, 'screen', side_effect=views) as dump, \
                patch.object(driver, 'adb') as adb, patch.object(driver.time, 'sleep'):
            driver.main()
            self.assertEqual(dump.call_count, len(views))
            self.assertEqual(adb.call_args_list.count(call('shell', 'input', 'tap', '55', '70')), 11)
            self.assertEqual(adb.call_args_list.count(
                call('shell', 'am', 'force-stop', driver.PACKAGE)), 2)

    def test_permanent_failure_is_bounded(self):
        with patch.object(driver, 'screen', return_value=blocked()), \
                patch.object(driver, 'adb') as adb, patch.object(driver.time, 'sleep'):
            with self.assertRaisesRegex(AssertionError, 'launcher still unresponsive'):
                driver.find('Profile', tap=True)
            self.assertEqual(adb.call_args_list.count(call('shell', 'input', 'tap', '55', '70')), 2)


if __name__ == '__main__':
    unittest.main()
