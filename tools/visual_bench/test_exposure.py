"""Run with python3 -m unittest discover -s tools/visual_bench."""
import unittest
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image

from capture import MANIFEST, measure


class ExposureTest(unittest.TestCase):
    def test_inclusive_thresholds_and_independent_channels(self):
        # Blue at 250 has luma 18.05, so it counts as both dark and near-white.
        colors = [(0,)*3, (20,)*3, (21,)*3, (234,)*3, (235,)*3, (255,)*3,
                  (250, 0, 0), (0, 250, 0), (0, 0, 250), (249, 0, 0)]
        image = Image.new('RGB', (MANIFEST['width'], MANIFEST['height']))
        image.putdata(colors * (image.width * image.height // len(colors)))
        with TemporaryDirectory() as directory:
            path = Path(directory) / 'thresholds.png'
            image.save(path)
            result = measure(path)
        self.assertEqual(result['brightPct'], 20)
        self.assertEqual(result['nearWhitePct'], 40)
        self.assertEqual(result['darkPct'], 30)
        self.assertEqual(result['whitePct'], 10)
        self.assertEqual(result['blackPct'], 10)

    def test_fractional_luma_is_not_rounded(self):
        # Just below 235 and just above 20.
        image = Image.new('RGB', (MANIFEST['width'], MANIFEST['height']), (235, 235, 234))
        image.putpixel((0, 0), (20, 20, 21))
        with TemporaryDirectory() as directory:
            path = Path(directory) / 'fractional.png'
            image.save(path)
            result = measure(path)
        self.assertEqual(result['brightPct'], 0)
        self.assertEqual(result['darkPct'], 0)
