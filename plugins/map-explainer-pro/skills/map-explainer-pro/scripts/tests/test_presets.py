"""Every story-style preset must resolve and only name SFX / music beds the sound engine can build."""
import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import mxp_common as mx  # noqa: E402
import sound_engine as se  # noqa: E402


class PresetTests(unittest.TestCase):
    def setUp(self):
        self.presets = mx.load_json(mx.PRESETS_PATH)

    def test_presets_resolve_and_sfx_exist(self):
        for name, p in self.presets["presets"].items():
            st = mx.resolve_style({"meta": {"story_style": name}})
            self.assertEqual(st["story_style"], name)
            for el, sfx in st.get("auto_sfx", {}).items():
                self.assertIn(sfx, se.SFX_BUILDERS, f"{name}: auto_sfx {el} -> {sfx}")
            self.assertIn(st.get("transition_sfx", "whoosh_deep"), se.SFX_BUILDERS, name)
            self.assertIn(p["music"]["bed"], se.MUSIC_BEDS, name)
            for mode in p["map_modes"]:
                self.assertTrue(mode in ("satellite", "dark_cutaway", "cutaway") or mode in self.presets["mode_palettes"], f"{name}: {mode}")

    def test_auto_sfx_defaults_exist(self):
        for el, sfx in mx.AUTO_SFX.items():
            self.assertIn(sfx, se.SFX_BUILDERS, el)
        self.assertEqual(sorted(se.SFX_NAMES), sorted(se.SFX_BUILDERS))

    def test_templates_use_known_styles(self):
        for sb_path in (mx.SKILL_DIR / "templates").glob("*/storyboard.json"):
            sb = json.loads(sb_path.read_text())
            style = sb["meta"].get("story_style")
            if style:
                self.assertIn(style, self.presets["presets"], sb_path)


if __name__ == "__main__":
    unittest.main()
