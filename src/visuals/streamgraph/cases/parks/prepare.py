"""Reproduce the approved CC0 slice without storing the national file.
Run explicitly, never on page load. Default: compare to the frozen extract.
"""
import csv
import hashlib
import json
from pathlib import Path
import sys
from urllib.request import urlopen

SOURCE = 'https://irma.nps.gov/DataStore/DownloadFile/756959?Reference=2317666'
OUT = Path(__file__).with_name('visits.json')
CODES = ('ACAD', 'YELL', 'ZION', 'JOTR', 'EVER')


def extract(feed):
    digest = hashlib.sha256()
    rows = {code: [None] * 12 for code in CODES}
    size = 0
    for i, line in enumerate(feed):
        size += len(line)
        if size > 80_000_000 or len(line) > 512:
            raise ValueError('Unexpected record or file size')
        digest.update(line)
        if i == 0:
            header = next(csv.reader([line.decode('utf-8-sig')]))
            if header != ['UnitCode', 'Year', 'Month', 'Statistic', 'Value']:
                raise ValueError('Unexpected schema')
        elif b'2025' in line and b'TRV' in line:
            code, year, month, measure, value = next(csv.reader([line.decode('utf-8')]))
            if year != '2025' or measure != 'TRV' or code not in rows:
                continue
            at = int(month) - 1
            if not 0 <= at < 12 or rows[code][at] is not None or not value.isdecimal():
                raise ValueError(f'Invalid or duplicated observation: {code} {month}')
            rows[code][at] = int(value)
    if any(None in months for months in rows.values()):
        raise ValueError('Missing observation; do not fill it with zero')
    if size != 72_212_002 or sum(map(sum, rows.values())) != 17_537_673:
        raise ValueError('Edition differs from review; investigate before use')
    return {'edition': '10.57830/2317666', 'sha256': digest.hexdigest(), 'values': rows}


if __name__ == '__main__':
    with urlopen(SOURCE, timeout=60) as response:
        if response.geturl() != SOURCE or 'Main_Data.csv' not in response.headers.get('Content-Disposition', ''):
            raise ValueError('Unexpected NPS response')
        result = extract(response)
    if sys.argv[1:] == ['--create']:
        with OUT.open('x', encoding='utf-8', newline='\n') as file:
            file.write(json.dumps(result, indent=2) + '\n')
    elif result != json.loads(OUT.read_text(encoding='utf-8')):
        raise SystemExit('Upstream change. No local files changed.')
    print('NPS 2025 · TRV · 60 keys · SHA-256:', result['sha256'])
