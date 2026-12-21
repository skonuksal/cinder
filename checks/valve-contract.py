"""Verify desktop class hooks against Valve's 1797451042 Steam UI ZIP.
Run python3 checks/valve-contract.py /path/to/steamui_websrc_all.zip.
The ZIP is never copied into or needed by Cinder at runtime.
"""
import sys, zipfile
from pathlib import Path
selectors = {
    'desktop': ('sVA9AvgOey4-', 'oLRWSnXHl10-', 'd6lC1DgobB8-', 'XE0-5ReyAJc-', 'AvYYV-KXj-0-', 'DzHIT5Uwdts-', 'HlxcAb-IEBU-', 'Bxv-rzq11qA-', 'vkanknXlxnc-', 'uht8-6ZJUF0-', 'O6-bj2KvXcU-', '_4jbG0oe2QO4-', 'td8i5i5b0Hw-', 'AG1LMhd36Ls-', '_2qaCGzBcyVI-', 'vhl-71y9Fbg-', '_4YWFTMJvaL0-'),
    'settings': ('Jt-Se-c8I-4-', 'OrbQbwXDhqM-', 'HDo1-kQMln0-', 'rB0bL-tvRQQ-', 'mSrabfQ3MsQ-', 'JQcvLkhr-Qg-', 'XLOnFhzOwb0-', 'sdAv22MJO9o-', 'KTfXqPwdNAE-', 'oYfpSHQqJEM-'),
    'address': ('_2qaCGzBcyVI-', 'g3QfAAQoQkU-', 'gQ1eYGQmceY-', 'Sp7UnemH-R4-', 'ACLNTwlZgVQ-'),
    'downloads': ('kBw3oxuz7a0-', 'JrWOCrOivs0-', 'siWAbdBaY88-', 'qydqUDB15Ng-', 'LDZidyvZoS0-', 'jJwiIDfMuJE-', 'pGpKExu33WQ-', 'PIL45o0G4NE-', 'bOxxUptzSrE-', 'MnuiyCnSeUc-', '_7857uPIMnqs-', '_7tE4AJWiGR8-'),
    'friend menu': ('n2n5yuvfD-s-', 'JFSzUCtMXFw-', 'vBujnFG7jC4-', '_76JQCA2LSJ0-', '_1PjdoSdI-Ds-', '_14S4-KzfcFY-', 'zYoYvSs-1ps-', 'NAZVjigYLJU-', '_1Zkw8Hwe0PE-'),
    'social': ('utQL2z8t8js-', 'xplDJzQRG2A-', 'pgLfQtIqMKk-', 'rnSSdvjnnIY-', '_78CF9aUvUeY-', 'CKeTo7GUttw-', 'vkipGY2XbEk-', 'pvP8JT4e7EA-', 'FcUxYTJ41iw-', 'kzKCSSWaRZ4-'),
    'game plane': ('PbWfCuawz0Q-', 'Qk5VHyLKkwI-', 'Ts7QPz3pNsA-', 'fXk6dtUE8Qc-', 'nXL8r1X8zLo-', 'dK5e9X-GnA8-', 'HXrEg6CEJKI-', 'VOsnySr5iHs-'),
    'context menu': ('tWKaLgB0owM-', 'O19fZ13-A5w-', 'kn3J3BWkqGc-'),
    'windows chrome': ('_1vRnipgcEJM-', 'OnJ8dHEJeWk-', 'lTKivHuJlDM-', 'g6Q-3IUe2mE-', '_-7-qiduVay0-', 'NrXJnE7n0oc-', '_56LqNWkTRfo-', 'VqBHOVNze5M-', '_36OzmTZ5Kwo-', '_7U251swWt7s-', 'RQcpt2-HN6o-', 'jMO7czlJARs-', 'S-tynbigxQA-'),
    'menu': ('VDQJuFEEWG0-', 'ytSNyYnMij4-', 'S6nGVtyaaOo-', 'Z66xkr0wN6Q-', 'YdiQsZuXg2E-', '_7kRaAK4EOMc-', 'odv3qL0jKrQ-', 'W3k-lO8dAVk-'),
    'review': ('uSPWpZWGB-M-', 'm0C0ZqW2lAg-', 'kz0P-9LLVOU-', 'nuwEvaeHuNM-', 'PrqLE6C-l2Y-', 'MSV4QYG7EVg-', 'EyKhYMC02pU-', 'O64vJx8zoz0-'),
    'overlay': ('_68Ebf3RFJvI-', 'a924d-UhvAk-', 'rfZwTCnSRyg-', 'OverlayTimeline'),
}
with zipfile.ZipFile(sys.argv[1]) as z:
    client = b" ".join(z.read(p) for p in z.namelist() if p.endswith(('.css','.js')))
for group, hooks in selectors.items():
    missing=[k for k in hooks if k.encode() not in client]
    assert not missing, f'{group}: {missing}'
root=Path(__file__).resolve().parents[1]
theme=' '.join(f.read_text(encoding='utf-8-sig') for f in [*root.glob('libraryroot.custom.*'),*root.joinpath('src').rglob('*.css'),*root.joinpath('src').rglob('*.js')])
old=('_1ENHEsrSLcTRtPQFl1F-wL','_39oUCO1OuizVPwcnnv88no','_3s0lkohH8wU2do0K1il28Y','_2UyOBeiSdBayaFdRa39N2O','_1rDh5rXSFZJOqCa4UpnI4z','_1bGewp3tfzqAF6fVTFFUOz')
assert not [k for k in old if k in theme], 'pre-Vite desktop hooks still present'
print(f'OK: {sum(map(len,selectors.values()))} Valve desktop hooks resolved, old core selectors not shipped')
