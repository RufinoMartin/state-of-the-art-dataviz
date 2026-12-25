import json
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[1]

class Collection(unittest.TestCase):
    def test_approved_exhibits_in_reading_order(self):
        catalog=json.loads((ROOT/'src/catalog.json').read_text(encoding='utf8'))
        expected={
            "streamgraph": [
                        "tokens",
                        "support",
                        "parks"
            ],
            "ternary": [
                        "engineering",
                        "corpus",
                        "liquidity"
            ],
            "fan": [
                        "etl",
                        "machining",
                        "inference"
            ],
            "sankey": [
                        "invoices",
                        "routing",
                        "payments"
            ],
            "strips": [
                        "automation",
                        "cache",
                        "capacity"
            ],
            "arcs": [
                        "releases",
                        "ledger",
                        "training"
            ],
            "dumbbell": [
                        "evals",
                        "settlement",
                        "uptime"
            ],
            "voronoi": [
                        "gpu",
                        "exposure",
                        "traffic"
            ],
            "treemap": [
                        "weights",
                        "storage",
                        "holdings"
            ],
            "ranked": [
                        "serving",
                        "transfers",
                        "builds"
            ],
            "multiples": [
                        "loss",
                        "arrears",
                        "load"
            ],
            "matrix": [
                        "models",
                        "rails",
                        "engines"
            ]
        }
        self.assertIsInstance(catalog,list)
        self.assertEqual([(v['id'],v['cases']) for v in catalog],list(expected.items()))
        for v in catalog:
            self.assertTrue(v['job'] and v['title'] and v['credits'])
            for name,url in v['credits']:
                self.assertTrue(name and url.startswith('https://'))
        rivals=json.loads((ROOT/'src/alternatives.json').read_text(encoding='utf8'))
        self.assertCountEqual(rivals,[case for ids in expected.values() for case in ids])
        for k,(a,b,reason) in rivals.items():
            self.assertTrue(a and b and a!=b and len(reason)>50,k)
