#!/usr/bin/env python3
"""Unit tests for scripts/color_resolver.py (flag-color matching + neighbour collision avoidance).

  python3 -m unittest discover -s .claude/skills/map-explainer-pro/scripts/tests -v
"""
import itertools
import re
import sys
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import color_resolver as cr  # noqa: E402
import mxp_common as mx  # noqa: E402

DB = cr.FlagDB()
HEX = re.compile(r"^#[0-9A-F]{6}$")

# the 193 UN member states + 2 observers, by ISO 3166 alpha-3
UN_ISO3 = """AFG ALB DZA AND AGO ATG ARG ARM AUS AUT AZE BHS BHR BGD BRB BLR BEL BLZ BEN BTN BOL BIH BWA BRA BRN BGR BFA BDI CPV KHM
CMR CAN CAF TCD CHL CHN COL COM COG COD CRI CIV HRV CUB CYP CZE DNK DJI DMA DOM ECU EGY SLV GNQ ERI EST SWZ ETH FJI FIN FRA GAB GMB
GEO DEU GHA GRC GRD GTM GIN GNB GUY HTI HND HUN ISL IND IDN IRN IRQ IRL ISR ITA JAM JPN JOR KAZ KEN KIR PRK KOR KWT KGZ LAO LVA LBN
LSO LBR LBY LIE LTU LUX MDG MWI MYS MDV MLI MLT MHL MRT MUS MEX FSM MDA MCO MNG MNE MAR MOZ MMR NAM NRU NPL NLD NZL NIC NER NGA MKD
NOR OMN PAK PLW PAN PNG PRY PER PHL POL PRT QAT ROU RUS RWA KNA LCA VCT WSM SMR STP SAU SEN SRB SYC SLE SGP SVK SVN SLB SOM ZAF SSD
ESP LKA SDN SUR SWE CHE SYR TJK TZA THA TLS TGO TON TTO TUN TUR TKM TUV UGA UKR ARE GBR USA URY UZB VUT VEN VNM YEM ZMB ZWE
VAT PSE""".split()


def resolve_group(*names):
    keys = [DB.canonical(n) for n in names]
    assert all(keys), f"unknown country in {names}"
    return keys, cr.assign([keys], DB)


class TestDatabase(unittest.TestCase):
    def test_all_un_members_present(self):
        missing = [c for c in UN_ISO3 if c not in DB.iso3]
        self.assertEqual(missing, [], f"missing UN members: {missing}")
        self.assertGreaterEqual(len(DB.db["countries"]), 195)

    def test_entries_have_four_valid_hex(self):
        for group in ("countries", "historical"):
            for k, v in DB.db[group].items():
                self.assertEqual(len(v["colors"]), 4, k)
                for h in v["colors"]:
                    self.assertRegex(h, HEX, f"{k}: {h}")

    def test_historical_powers_present(self):
        for k in ("england", "kingdom_of_france", "roman_empire", "ottoman_empire", "byzantine_empire", "spanish_empire", "ussr",
                  "holy_roman_empire", "mongol_empire", "british_empire", "burgundy", "scotland", "prussia", "austria_hungary"):
            self.assertIn(k, DB.db["historical"], k)

    def test_canonical_lookup(self):
        self.assertEqual(DB.canonical("uk"), "united_kingdom")
        self.assertEqual(DB.canonical("GBR"), "united_kingdom")
        self.assertEqual(DB.canonical("GIB"), "united_kingdom")  # dependency -> sovereign
        self.assertEqual(DB.canonical("FR1"), "france")  # Natural Earth SOV_A3
        self.assertEqual(DB.canonical("SDS"), "south_sudan")  # Natural Earth ADM0_A3 quirk
        self.assertEqual(DB.canonical("medieval_france"), "kingdom_of_france")
        self.assertEqual(DB.canonical("Soviet Union"), "ussr")
        self.assertIsNone(DB.canonical("#FF0000"))

    def test_real_flag_colors(self):
        self.assertEqual(DB.colors("spain")[:2], ["#AA151B", "#F1BF00"])
        self.assertEqual(DB.colors("france")[0], "#0055A4")
        self.assertEqual(DB.colors("japan")[0], "#BC002D")


class TestColorMath(unittest.TestCase):
    def test_ciede2000_reference(self):
        # Sharma, Wu & Dalal (2005) test pairs
        pairs = [((50.0, 2.6772, -79.7751), (50.0, 0.0, -82.7485), 2.0425), ((50.0, 2.5, 0.0), (73.0, 25.0, -18.0), 27.1492),
                 ((60.2574, -34.0099, 36.2677), (60.4626, -34.1751, 39.4387), 1.2644)]
        for a, b, want in pairs:
            ha, hb = cr.rgb_hex(cr.lab_to_rgb(a)), cr.rgb_hex(cr.lab_to_rgb(b))
            self.assertAlmostEqual(cr.delta_e2000_lab(a, b), want, places=3)
            self.assertGreaterEqual(cr.delta_e2000(ha, hb), 0)

    def test_identity_and_extremes(self):
        self.assertAlmostEqual(cr.delta_e2000("#123456", "#123456"), 0.0, places=6)
        self.assertAlmostEqual(cr.delta_e2000("#FFFFFF", "#000000"), 100.0, places=2)

    def test_map_safe_clamps_white_and_black(self):
        L_white = cr.lab_of(cr.map_safe("#FFFFFF"))[0]
        L_black = cr.lab_of(cr.map_safe("#000000"))[0]
        self.assertLessEqual(L_white, cr.MAP_L[1] + 0.6)
        self.assertGreaterEqual(L_black, cr.MAP_L[0] - 0.6)
        self.assertEqual(cr.map_safe("#AA151B"), "#AA151B")  # in-range colors untouched

    def test_collision_detection(self):
        self.assertTrue(cr.collides("#AA151B", "#DA291C"))  # Spain red vs Portugal red
        self.assertTrue(cr.collides("#012169", "#0055A4"))  # UK navy vs France blue (hue proximity)
        self.assertFalse(cr.collides("#AA151B", "#0055A4"))  # red vs blue


class TestNeighbourCollisions(unittest.TestCase):
    """The 5 required neighbour groups: every pair in a group must end up visually distinct."""

    def assert_distinct(self, res):
        for (a, ra), (b, rb) in itertools.combinations(res.items(), 2):
            self.assertFalse(cr.collides(ra["fill"], rb["fill"]), f"{a} {ra['fill']} collides with {b} {rb['fill']}")
            self.assertGreaterEqual(cr.delta_e2000(ra["fill"], rb["fill"]), cr.DE_MIN)

    def assert_from_flag(self, key, res):
        flag = [cr.map_safe(c) for c in DB.colors(key)[:3]]
        self.assertIn(res[key]["fill"], flag, f"{key} got {res[key]['fill']} ({res[key]['slot']}), not a flag color {flag}")

    def test_spain_france_portugal(self):
        keys, res = resolve_group("spain", "france", "portugal")
        self.assert_distinct(res)
        self.assertEqual(res["spain"]["slot"], "primary")
        self.assertEqual(res["france"]["slot"], "primary")
        self.assertEqual(res["portugal"]["slot"], "secondary")  # Portugal red collides with Spain -> flag green
        self.assertEqual(res["portugal"]["fill"], "#046A38")
        for k in keys:
            self.assert_from_flag(k, res)

    def test_uk_france(self):
        keys, res = resolve_group("uk", "france")
        self.assert_distinct(res)
        self.assertEqual(res["united_kingdom"]["slot"], "primary")
        self.assertEqual(res["france"]["slot"], "secondary")  # both blue -> France falls back to flag red
        for k in keys:
            self.assert_from_flag(k, res)

    def test_usa_uk(self):
        keys, res = resolve_group("usa", "uk")
        self.assert_distinct(res)
        self.assertEqual(res["united_states"]["slot"], "primary")
        self.assertEqual(res["united_kingdom"]["slot"], "secondary")
        for k in keys:
            self.assert_from_flag(k, res)

    def test_philippines_china_japan(self):
        keys, res = resolve_group("philippines", "china", "japan")
        self.assert_distinct(res)
        self.assertEqual(res["philippines"]["fill"], "#0038A8")
        self.assertEqual(res["china"]["fill"], "#EE1C25")
        self.assertNotEqual(res["japan"]["slot"], "primary")  # Japan red collides with China red
        for k in keys:
            self.assert_from_flag(k, res)

    def test_germany_poland(self):
        keys, res = resolve_group("germany", "poland")
        self.assert_distinct(res)
        self.assertEqual(res["germany"]["slot"], "primary")
        self.assertEqual(res["poland"]["slot"], "secondary")  # Poland red vs German red -> map-safe white
        for k in keys:
            self.assert_from_flag(k, res)

    def test_priority_flips_fallback(self):
        res = cr.assign([["spain", "portugal"]], DB, priority=["portugal"])
        self.assertEqual(res["portugal"]["slot"], "primary")
        self.assertNotEqual(res["spain"]["slot"], "primary")

    def test_no_collision_across_scenes_keeps_primary(self):
        # Spain and Portugal never share a scene -> both keep their primary red
        res = cr.assign([["spain"], ["portugal"]], DB)
        self.assertEqual(res["spain"]["slot"], "primary")
        self.assertEqual(res["portugal"]["slot"], "primary")

    def test_hue_shift_when_all_flag_colors_collide(self):
        # three near-identical reds + Poland, whose flag is only red/white
        res = cr.assign([["poland", "switzerland", "denmark", "canada"]], DB)
        self.assert_distinct(res)


class TestStoryboardPalette(unittest.TestCase):
    def sb(self, scenes, features, style="history-comedy"):
        return {"meta": {"story_style": style}, "geo": {"features": features}, "scenes": scenes}

    def test_enclave_inherits_parent(self):
        sb = self.sb(
            [{"id": "a", "layers": [{"feature": "spain"}, {"feature": "llivia"}, {"feature": "france"}]}],
            [{"id": "spain", "source": "natural_earth", "adm0_a3": "ESP"}, {"id": "france", "source": "natural_earth", "adm0_a3": "FRA"},
             {"id": "llivia", "source": "osm", "parent": "spain"}],
        )
        pal = cr.build_palette(sb)
        self.assertEqual(pal["territories"]["llivia"]["parent"], "spain")
        self.assertNotIn("llivia", pal["resolution"]["assigned"])

    def test_conquest_swap_is_distinct(self):
        sb = self.sb(
            [{"id": "loire", "layers": [], "elements": [{"type": "TerritoryConquestWipe", "feature": "loire", "from": "england", "to": "kingdom_of_france"}]}],
            [{"id": "loire", "source": "inline", "country": "england", "type": "Polygon", "coordinates": []}],
        )
        pal = cr.build_palette(sb)
        a = pal["resolution"]["assigned"]
        self.assertEqual(pal["resolution"]["conquests"][0]["from"], "england")
        self.assertEqual(a["england"]["fill"], "#CE1124")  # England red ...
        self.assertEqual(a["kingdom_of_france"]["fill"], "#1C3F94")  # ... flips to royal France blue
        self.assertFalse(cr.collides(a["england"]["fill"], a["kingdom_of_france"]["fill"]))

    def test_legacy_storyboard_keeps_locked_palette(self):
        sb = mx.load_json(cr.mx.SKILL_DIR / "templates" / "spain-borders" / "storyboard.json")
        pal = cr.build_palette(sb)
        legacy = mx.load_json(mx.COLORS_PATH)
        self.assertTrue(pal["resolution"]["legacy_locked"])
        for k in ("spain", "france", "portugal", "andorra", "morocco", "uk"):
            self.assertEqual(pal["countries"][k]["fill"], legacy["countries"][k]["fill"])

    def test_hundred_years_war_template(self):
        sb = mx.load_json(cr.mx.SKILL_DIR / "templates" / "hundred-years-war" / "storyboard.json")
        pal = cr.build_palette(sb)
        a = pal["resolution"]["assigned"]
        for k in ("england", "kingdom_of_france", "burgundy"):
            self.assertIn(k, a)
        for g in pal["resolution"]["scenes"]:
            for x, y in itertools.combinations(g["keys"], 2):
                self.assertFalse(cr.collides(a[x]["fill"], a[y]["fill"]), f"{g['scene']}: {x} vs {y}")
        self.assertEqual(pal["territories"]["english_france_1429"]["parent"], "england")


class TestSubnationalKeys(unittest.TestCase):
    def test_override_keys_reach_palette(self):
        sb = {"schema_version": 2, "meta": {"story_style": "modern-geography",
              "colors": {"overrides": {"dubai": "#F5B70A", "abu_dhabi": "#E5484D"}}},
              "geo": {"features": [{"id": "dubai", "name": "Dubai", "source": "osm", "osm": "R1"},
                                   {"id": "abu_dhabi", "source": "osm", "osm": "R2"}]},
              "scenes": [{"id": "a", "layers": [{"feature": "dubai"}, {"feature": "abu_dhabi"}]}]}
        pal = cr.build_palette(sb)
        self.assertEqual(pal["countries"]["dubai"]["fill"], "#F5B70A")
        self.assertEqual(pal["countries"]["dubai"]["name"], "Dubai")
        self.assertEqual(pal["countries"]["abu_dhabi"]["name"], "Abu Dhabi")
        self.assertIn("dubai", pal["resolution"]["scenes"][0]["keys"])


if __name__ == "__main__":
    unittest.main(verbosity=2)
