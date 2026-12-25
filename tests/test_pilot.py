import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PARKS = ROOT / 'src/visuals/streamgraph/cases/parks'


class PublishedData(unittest.TestCase):
    def test_pinned_edition_preserves_sixty_monthly_counts(self):
        source = PARKS / 'visits.json'
        self.assertTrue(source.is_file(), 'Missing reviewed park extract')
        extract = json.loads(source.read_text(encoding='utf8'))
        self.assertEqual(extract['edition'], '10.57830/2317666')
        self.assertRegex(extract['sha256'], '^[a-f0-9]{64}$')
        values = extract['values']
        self.assertEqual(set(values), {'ACAD', 'EVER', 'JOTR', 'ZION', 'YELL'})
        for rows in values.values():
            self.assertEqual(len(rows), 12)
            self.assertTrue(all(type(x) is int and x >= 0 for x in rows))
        self.assertEqual(sum(map(sum, values.values())), 17537673)
        self.assertEqual(values['YELL'][6], 975109)
        self.assertEqual(sum(values['ZION']), 4984525)
        self.assertEqual(sum(values['YELL']), 4762988)
        self.assertEqual(sum(values['ACAD']), 4079318)
