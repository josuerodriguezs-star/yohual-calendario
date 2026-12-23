#!/usr/bin/env python3
"""Agrega un resultado verificado a resultados.json."""
import datetime, json, pathlib
def pide(t):
    while True:
        v = input(t + ': ').strip()
        if v: return v
p = pathlib.Path('resultados.json')
l = json.loads(p.read_text(encoding='utf-8'))
l.append(dict(premio=pide('Premiación'), fecha=datetime.date.today().isoformat(), titulo=pide('Título'), texto=pide('Texto breve'), liga=pide('Liga de la fuente (https)')))
p.write_text(json.dumps(l, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
print('Agregado. Falta: git add resultados.json && git commit -m "Resultado" && git push')
