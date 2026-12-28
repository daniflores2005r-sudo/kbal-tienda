#!/usr/bin/env python3
"""
Música y efectos de los videos de las redes. Todo se hace con código, así que es de Kbal y no
hay licencias que pagar. Los tiempos son los mismos de lienzo.html.

    python3 redes/estudio/sonido.py              las cinco
    python3 redes/estudio/sonido.py tres-90      solo esa

Sale un .m4a por cada mezcla de tipo de video y pulso en redes/estudio/sonido/.
Necesita numpy, scipy y ffmpeg.
"""
import json, os, subprocess, sys, tempfile, wave
import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt, sosfiltfilt

SR = 48000
AQUI = os.path.dirname(os.path.abspath(__file__))
db = lambda x: 10 ** (x / 20)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
filtro = lambda x, tipo, f, n=2: sosfilt(butter(n, f, tipo, fs=SR, output='sos'), x)
tiempo = lambda d: np.arange(int(d * SR)) / SR


class Pista:
    """Dos canales donde se van poniendo sonidos."""
    def __init__(self, d):
        self.x = np.zeros((int(d * SR), 2)); self.azar = np.random.default_rng(7)

    def pon(self, s, t, v=0.0, p=0.0, suelto=0.0):
        """s sonido, t segundo, v volumen en dB, p de -1 (izquierda) a 1 (derecha)"""
        t = t + self.azar.uniform(-suelto, suelto)
        if s.ndim == 1:
            a = (p + 1) * np.pi / 4; s = np.stack([s * np.cos(a), s * np.sin(a)], 1) * 1.2
        i = int(round(t * SR)); a, b = max(0, i), min(len(self.x), i + len(s))
        if b > a: self.x[a:b] += db(v) * s[a - i:b - i]


# ───────── instrumentos ─────────
rng = np.random.default_rng(5)

def marimba(m, d=1.1, dura=1.0):
    f = hz(m); t = tiempo(d); k = (3.6 + f / 210) / dura
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * k) + 0.36 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * k * 3.2)
    if f * 9.4 < 15000: x += .07 * np.sin(2 * np.pi * 9.4 * f * t) * np.exp(-t * k * 8)
    golpe = filtro(rng.standard_normal(len(t)), 'low', 1500) * np.exp(-t * 170)
    return (x + .22 * golpe) * np.minimum(1, t * 900) * np.minimum(1, (d - t) * 60)

def cuerda(m, d=.5, brillo=.55, apaga=.10):
    """guitarra: una ráfaga de ruido que da vueltas y se va apagando"""
    f = hz(m); P = SR / f; n = int(P); r = P - n; q = .22
    nucleo = np.convolve([q, 1 - 2 * q, q], [1 - r, r]) * .994
    a = np.zeros(n + 3); a[0] = 1; a[n - 1:n + 3] = -nucleo
    ex = np.zeros(int(d * SR)); e = lfilter([brillo], [1, brillo - 1], rng.uniform(-1, 1, n)); ex[:n] = e - e.mean()
    x = lfilter([1], a, ex); t = tiempo(d)[:len(x)]
    x *= np.minimum(1, np.maximum(0, d - t) / apaga); return x / (np.abs(x).max() + 1e-9)

def bajo(m, d):
    f = hz(m); t = tiempo(d + .05); fase = 2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-t * 90))) / SR
    x = np.sin(fase) + .42 * np.sin(2 * fase) + .16 * np.sin(3 * fase) * np.exp(-t * 6)
    return np.tanh(1.3 * x * np.exp(-t * 1.9)) * np.minimum(1, t * 260) * np.minimum(1, np.maximum(0, d + .05 - t) * 28)

def bombo(f0=125, f1=48, d=.34, k=11):
    t = tiempo(d); x = np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * 34)) / SR) * np.exp(-t * k)
    return np.tanh(1.5 * (x + .35 * filtro(rng.standard_normal(len(t)), 'low', 3200) * np.exp(-t * 130))) * np.minimum(1, (d - t) * 60)

def palma(d=.22):
    t = tiempo(d); e = sum(np.where(t >= o, np.exp(-(t - o) * k), 0) for o, k in ((0, 260), (.011, 260), (.022, 30)))
    izq, der = (filtro(rng.standard_normal(len(t)), 'band', [950, 4800]) * e for _ in 'ab'); return np.stack([izq, der], 1) * .8

def guiro(d):
    t = tiempo(d); raspa = np.abs(np.sin(np.pi * np.cumsum(46 + 40 * t / d) / SR)) ** 5
    e = np.minimum(1, t / (d * .25)) * np.minimum(1, (d - t) / (d * .22)); return filtro(rng.standard_normal(len(t)), 'band', [2600, 8200]) * raspa * e

def tambor(f=215, d=.26, seco=False):
    t = tiempo(d); x = np.sin(2 * np.pi * np.cumsum(f * (1 + .35 * np.exp(-t * 70))) / SR) * np.exp(-t * (34 if seco else 15))
    return x + (.7 if seco else .25) * filtro(rng.standard_normal(len(t)), 'band', [900, 4200]) * np.exp(-t * 85)

def platillo(d=.05, k=70):
    t = tiempo(d); return filtro(rng.standard_normal(len(t)), 'high', 7600, 4) * np.exp(-t * k) * np.minimum(1, (d - t) * 90)

def maraca(d=.09):
    t = tiempo(d); return filtro(rng.standard_normal(len(t)), 'band', [5200, 11500]) * np.minimum(1, t / .014) * np.exp(-t * 42)

def colchon(ms, d):
    """acorde suave de fondo"""
    t = tiempo(d + .25); x = np.zeros((len(t), 2))
    for j, m in enumerate(ms):
        for c, des in ((0, -.05), (1, .05)):
            f = hz(m + des); x[:, c] += sum(np.sin(2 * np.pi * f * h * t + j + h) / h ** 1.7 for h in (1, 2, 3, 4))
    return x / len(ms) * (np.minimum(1, t / .07) * np.minimum(1, np.maximum(0, d + .25 - t) / .25))[:, None]

# ───────── efectos ─────────
def barrido(d, f0, f1, pico=.7, q=.9, lado=1):
    n = int(d * SR); u = np.arange(n) / n; x = rng.standard_normal(n); fc = 2 * np.sin(np.pi * np.minimum(f0 * (f1 / f0) ** u, 9000) / SR); y = np.empty(n); lo = ba = 0.0
    for i in range(n): lo += fc[i] * ba; hi = x[i] - lo - q * ba; ba += fc[i] * hi; y[i] = ba
    y *= np.where(u < pico, (u / pico) ** 2.2, ((1 - u) / (1 - pico)) ** 1.6); a = (np.linspace(-.6, .6, n) * lado + 1) * np.pi / 4
    return np.stack([y * np.cos(a), y * np.sin(a)], 1) / (np.abs(y).max() + 1e-9) * 1.2

def pop(f, d=.12, s=1.9):
    t = tiempo(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + (s - 1) * np.exp(-t * 60))) / SR) * np.exp(-t * 34) * np.minimum(1, t * 900) * np.minimum(1, (d - t) * 90)

def campana(m, d=1.0):
    f = hz(m); t = tiempo(d); return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t * e) for a, k, e in ((1, 1, 5), (.5, 2, 7), (.28, 3.01, 10), (.16, 5.4, 16)) if f * k < 16000) * np.minimum(1, t * 700) * np.minimum(1, (d - t) * 20) / 1.6

def golpe():
    t = tiempo(.9); return bombo(170, 42, .9, 6) * .9 + filtro(rng.standard_normal(len(t)), 'high', 4200) * np.exp(-t * 7) * .16


# ───────── canciones ─────────
# acordes: raíz del bajo y notas del acorde (números MIDI)
AC = {'D': (38, [62, 66, 69]), 'A': (33, [61, 64, 69]), 'G': (31, [62, 67, 71]), 'Bm': (35, [62, 66, 71]), 'Em': (40, [64, 67, 71]),
      'g': (31, [62, 67, 71]), 'd': (38, [62, 66, 69]), 'e': (40, [64, 67, 71]), 'c': (36, [64, 67, 72]), 'a': (33, [64, 69, 72])}
# melodías de dos tiempos para la marimba, a 90: (tiempo, nota)
RIT = (0, .5, .75, 1.25, 1.5)
MEL = {'D1': [(0, 78), (.5, 81), (.75, 78), (1.25, 76), (1.5, 74)], 'A1': [(0, 76), (.5, 76), (.75, 73), (1.25, 69), (1.5, 71), (1.75, 73)],
       'D2': [(0, 74), (.5, 78), (.75, 81), (1.25, 78), (1.5, 74)], 'G1': [(0, 71), (.5, 74), (.75, 79), (1.25, 78), (1.5, 76), (1.75, 74)],
       'Bm1': [(0, 78), (.5, 74), (.75, 78), (1.25, 83), (1.5, 81)], 'G2': [(0, 79), (.5, 79), (.75, 78), (1.25, 76), (1.5, 74), (1.75, 76)],
       'Em1': [(0, 79), (.5, 76), (.75, 79), (1.25, 83), (1.5, 79)], 'A2': [(0, 81), (.5, 76), (.75, 81), (1.25, 85), (1.5, 81), (1.75, 83)]}

def cumbia(P, celdas, b, melodia=True):
    """celdas: (tiempo inicial, acorde, melodía o None). Cada celda dura dos tiempos (o los que diga el cuarto dato)."""
    for c in celdas:
        i, ac, mel = c[:3]; n = c[3] if len(c) > 3 else 2; raiz, notas = AC[ac]; t0 = i * b
        P['bajo'].pon(bajo(raiz, .86 * b), t0)
        if n > 1: P['bajo'].pon(bajo(raiz + 7, .42 * b), t0 + b, -1.5); P['bajo'].pon(bajo(raiz + 12, .40 * b), t0 + 1.5 * b, -2.5)
        for k in range(n):
            for j, m in enumerate(notas): P['cuerda'].pon(cuerda(m, .34, apaga=.12), t0 + (k + .5) * b + j * .008, -3 if k else 0, .35, .003)
        P['fondo'].pon(colchon([m - 12 for m in notas], n * b), t0)
        P['perc'].pon(bombo(), t0, -1); P['perc'].pon(guiro(.52 * b), t0, -11, -.35)
        if n > 1:
            P['perc'].pon(guiro(.20 * b), t0 + b, -11, -.35); P['perc'].pon(guiro(.20 * b), t0 + 1.5 * b, -10, -.35)
            P['perc'].pon(palma(), t0 + b, -12); P['perc'].pon(tambor(215), t0 + 1.5 * b, -9, .3, .003); P['perc'].pon(tambor(285, seco=True), t0 + 1.75 * b, -12, .3, .003)
        for k in range(n * 4): P['perc'].pon(maraca(), t0 + k * b / 4, -19 - 5 * (k % 2) + 2 * (k % 4 == 2), .5, .003)
        for q, m in (MEL[mel] if mel and melodia else []):
            P['marimba'].pon(marimba(m), t0 + q * b, 0 if q in (0, .75) else -2, -.12, .004); P['marimba'].pon(marimba(m - 12), t0 + q * b, -9, .2, .004)

def pop120(P, celdas, b):
    """lo mismo a 120, más bailable: bombo en cada tiempo y arpegio de marimba"""
    for v, (i, ac) in enumerate(celdas):
        raiz, n3 = AC[ac]; t0 = i * b; a, m2, c = n3; esc = [a, m2, c, a + 12, m2 + 12]
        for k in range(2):
            P['perc'].pon(bombo(135, 47, .30, 12), t0 + k * b, 0); P['perc'].pon(platillo(.13, 24), t0 + (k + .5) * b, -17, .25, .002)
        P['perc'].pon(palma(), t0 + b, -8)
        for k in range(8): P['perc'].pon(maraca(), t0 + k * b / 4, -20 - 4 * (k % 2), -.4, .002)
        for q, d, s, vol in ((0, .42, 0, 0), (.5, .2, 12, -2), (.75, .2, 0, -1.5), (1, .42, 0, 0), (1.5, .2, 7, -2), (1.75, .2, 12, -3)): P['bajo'].pon(bajo(raiz + s, d * b), t0 + q * b, vol)
        for q in (.5, 1.5):
            for j, m in enumerate(n3): P['cuerda'].pon(cuerda(m, .26, apaga=.1), t0 + q * b + j * .006, -1, .35, .003)
        P['fondo'].pon(colchon([m - 12 for m in n3], 2 * b), t0)
        fig = ((0, 3), (.25, 2), (.5, 3), (.75, 4), (1.25, 3), (1.5, 1), (1.75, 2)) if v % 2 == 0 else ((0, 4), (.5, 3), (.75, 2), (1, 3), (1.5, 4), (1.75, 3))
        for q, g in fig:
            m = esc[g]; P['marimba'].pon(marimba(m, .9), t0 + q * b, 1 if q in (0, .75) else -1.5, -.12, .003); P['marimba'].pon(marimba(m + 12, .8), t0 + q * b, -6, .2, .003)

def remate(P, t, b, notas, raiz):
    """acorde final, cuando aparece el logo"""
    P['bajo'].pon(bajo(raiz, 1.5), t); P['bajo'].pon(bajo(raiz + 12, 1.2), t, -5)
    for j, m in enumerate(notas): P['marimba'].pon(marimba(m, 1.8, 2.1), t + j * .035, -1.5, -.5 + j / max(1, len(notas) - 1)); P['fx'].pon(campana(m + 12, 1.6), t + .02 + j * .04, -21, .5 - j / max(1, len(notas) - 1))
    for j, m in enumerate(notas[:3]): P['cuerda'].pon(cuerda(m, 1.6, .5, 1.0), t + j * .012, 0, .3)
    P['fondo'].pon(colchon([m - 12 for m in notas[:3]], 1.6), t); P['fx'].pon(golpe(), t, -7)

def despedida(P, t, b, m, raiz):
    """dos notas para terminar"""
    P['marimba'].pon(marimba(m - 5, .6), t, -4); P['marimba'].pon(marimba(m, 1.2, 1.6), t + .5 * b, -2); P['marimba'].pon(marimba(m - 12, 1.2, 1.6), t + .5 * b, -6)
    P['bajo'].pon(bajo(raiz, .7), t + .5 * b, -2); P['perc'].pon(bombo(), t + .5 * b, -3); P['perc'].pon(palma(), t + .5 * b, -11)

corte = lambda P, t, v=-15, d=.42, lado=1: P['fx'].pon(barrido(d, 280, 3800, .78, lado=lado), t - .78 * d + .02, v)
def precio(P, t, m): P['fx'].pon(pop(430, .15), t + .02, -15, -.3); P['fx'].pon(campana(m, .7), t + .10, -20, -.3); P['fx'].pon(campana(m + 5, .8), t + .16, -20, -.2)
def cierre(P, c0, b, productos=0):
    corte(P, c0, -13); P['fx'].pon(golpe(), c0, -13)
    for i in range(productos): P['fx'].pon(pop(430 + 90 * i), c0 + i * .08 + .02, -17, -.4 + .4 * i)
    a = c0 + 2 * b; corte(P, a, -15, .36, -1); P['fx'].pon(pop(520, .14), a + .36, -17)
    P['fx'].pon(pop(620, .11), a + .68, -21); P['fx'].pon(pop(700, .11), a + .88, -21)

def pieza(nombre):
    """devuelve (duración, pistas) con los mismos tiempos de lienzo.html"""
    tipo, bpm = nombre.split('-'); b = 60 / int(bpm); h = 4 * b
    total = {'tres-90': 21, 'tres-120': 29, 'mapa-90': 21, 'muro-120': 32, 'como-90': 25}[nombre] * b
    P = {k: Pista(total) for k in ('bajo', 'cuerda', 'fondo', 'perc', 'marimba', 'fx')}
    P['fx'].pon(golpe(), 0, -14)
    if nombre == 'tres-90':
        cumbia(P, [(0, 'D', 'D1'), (2, 'A', 'A1'), (4, 'D', 'D2'), (6, 'G', 'G1'), (8, 'Bm', 'Bm1'), (10, 'G', 'G2'), (12, 'Em', 'Em1'), (14, 'A', 'A2'), (16, 'G', None, 1), (17, 'A', None, 1)], b)
        for q, m in ((16, 83), (16.25, 81), (16.5, 79), (16.75, 74), (17, 76), (17.25, 79), (17.5, 81), (17.75, 85)): P['marimba'].pon(marimba(m), q * b, -1, -.1)
        remate(P, 18 * b, b, [62, 66, 69, 74, 78, 81], 38); despedida(P, 19.5 * b, b, 86, 38)
    if nombre == 'como-90':
        cumbia(P, [(0, 'D', 'D1'), (2, 'A', 'A1'), (4, 'D', 'D2'), (6, 'G', 'G1'), (8, 'Bm', 'Bm1'), (10, 'G', 'G2'), (12, 'Em', 'Em1'), (14, 'A', 'A2'), (16, 'D', 'D1'), (18, 'G', 'G2'), (20, 'G', None, 1), (21, 'A', None, 1)], b)
        for q, m in ((20, 83), (20.25, 81), (20.5, 79), (20.75, 74), (21, 76), (21.25, 79), (21.5, 81), (21.75, 85)): P['marimba'].pon(marimba(m), q * b, -1, -.1)
        remate(P, 22 * b, b, [62, 66, 69, 74, 78, 81], 38); despedida(P, 23.5 * b, b, 86, 38)
    if nombre == 'mapa-90':
        cumbia(P, [(0, 'D', 'D1'), (2, 'A', 'A1')], b)
        cumbia(P, [(4, 'D', None), (6, 'G', None), (8, 'Em', None, 1), (9, 'A', None)], b)
        for i, m in enumerate((62, 64, 66, 67, 69, 71, 73, 74, 76, 78, 79, 81, 83, 85)):  # una nota por departamento
            t = (4 + i / 2) * b; P['marimba'].pon(marimba(m + 12 if m < 74 else m, 1.0, 1.3), t, 1, -.6 + i * .09); P['marimba'].pon(marimba(m if m < 74 else m - 12, 1.0), t, -5, -.6 + i * .09); P['fx'].pon(pop(330 + 26 * i, .10), t, -19, -.6 + i * .09)
        cumbia(P, [(11, 'D', 'D2'), (13, 'G', 'G1'), (15, 'A', None, 1), (16, 'G', None, 1), (17, 'A', None, 1)], b)
        for q, m in ((15, 81), (15.5, 76), (15.75, 81), (16, 83), (16.25, 81), (16.5, 79), (16.75, 74), (17, 76), (17.25, 79), (17.5, 81), (17.75, 85)): P['marimba'].pon(marimba(m), q * b, -1, -.1)
        P['marimba'].pon(marimba(86, 1.4, 1.8), 11 * b, 0); P['fx'].pon(golpe(), 11 * b, -8)
        for i in range(12): P['fx'].pon(campana([74, 78, 81, 86, 90, 93][i % 6], .6), 11 * b + .03 + i * .05, -25, (-1) ** i * .5)
        corte(P, 12 * b, -17, .34); P['fx'].pon(pop(300, .2), 12 * b + .2, -13)
        remate(P, 18 * b, b, [62, 66, 69, 74, 78, 81], 38); despedida(P, 19.5 * b, b, 86, 38)
    if bpm == '120':
        n = 'g d e c g d e c a d d'.split(); pop120(P, [(2 * i, a) for i, a in enumerate(n)], b)
        if tipo == 'muro': pop120(P, [(22, 'g'), (24, 'e'), (26, 'c')], b); L = 28
        else: pop120(P, [(22, 'c')], b); L = 24
        for q, m in ((-1, 78), (-.75, 81), (-.5, 84), (-.25, 86)): P['marimba'].pon(marimba(m, .7), (L + q) * b, -1, -.1)
        remate(P, L * b, b, [67, 71, 74, 79, 83, 86], 31); despedida(P, (L + 2.5) * b, b, 91, 31)
    # efectos de cada tipo
    if tipo == 'tres':
        s = (6 if bpm == '120' else 4) * b
        for i in range(3): P['fx'].pon(pop((330, 400, 480)[i], .15), .03 + i * b / 2, -15, (0, -.5, .5)[i])
        for i in range(3): a = h + i * s; corte(P, a, -14, lado=(-1) ** i); P['fx'].pon(pop(300, .16), a + .10, -17, -.4); precio(P, a + b, 81 if bpm == '90' else 83)
        cierre(P, h + 3 * s, b, 3)
    if tipo == 'mapa': corte(P, h, -16); corte(P, 11 * b, -13, .5); cierre(P, 16 * b, b)
    if tipo == 'muro':
        for i in range(2): P['fx'].pon(barrido(.22, 900, 4200, .5), i * b / 2, -18)
        for i in range(9): a = h + 2 * i * b; corte(P, a, -17, .28, (-1) ** i); P['fx'].pon(pop(430, .13), a + .20, -16, -.3); P['fx'].pon(campana(83 if i % 2 else 86, .6), a + .27, -22, -.3)
        corte(P, 22 * b, -13, .5)
        for i in range(9): P['fx'].pon(pop(330 + 45 * i, .10), 22 * b + .02 + i * .05, -17, (i % 3 - 1) * .5)
        cierre(P, 26 * b, b)
    if tipo == 'como':
        for i in range(4): a = h + i * 4 * b; corte(P, a, -14, lado=(-1) ** i); P['fx'].pon(pop(300, .16), a + .10, -17, -.4)
        t = h + 4 * b + 1.5 * b; P['fx'].pon(pop(760, .10), t, -11); P['fx'].pon(campana(81, .7), t + .10, -17); P['fx'].pon(campana(86, .9), t + .18, -17)
        t3 = h + 12 * b; P['fx'].pon(bombo(110, 55, .3, 13), t3 + .30, -8); P['fx'].pon(barrido(.34, 400, 2600, .6), t3 + b, -14); precio(P, t3 + 2 * b, 86); cierre(P, h + 16 * b, b)
    return total, P

VOL = {'marimba': -10.5, 'bajo': -11.5, 'cuerda': -9.5, 'fondo': -22, 'perc': -3.5, 'fx': 2.5}
ECO = {'marimba': .16, 'cuerda': .20, 'perc': .07, 'fx': .14, 'fondo': .10, 'bajo': 0}

def mezcla(nombre):
    d, P = pieza(nombre); n = int(round(d * SR)); r = np.random.default_rng(3); t = np.arange(int(1.1 * SR)) / SR
    ir = filtro(r.standard_normal((len(t), 2)).T, 'band', [320, 6200], 1).T * np.exp(-t * 6.2)[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); seco = np.zeros((n, 2)); eco = np.zeros((n, 2)); inf = {}
    for k, p in P.items():
        x = np.pad(p.x, ((0, max(0, n - len(p.x))), (0, 0)))[:n]
        if k in ('cuerda', 'fondo', 'marimba'): x = filtro(x.T, 'high', 130 if k != 'marimba' else 180).T
        x = x * db(VOL[k]); inf[k] = x; seco += x; eco += x * ECO[k]
    seco += np.stack([fftconvolve(eco[:, c], ir[:, c])[:n] for c in (0, 1)], 1) * 1.0
    m = filtro(seco.T, 'high', 34).T; m += .30 * filtro(m.T, 'high', 3000, 1).T; g = int(.30 * SR); m[-g:] *= (np.linspace(1, 0, g) ** 1.4)[:, None]
    # compresor suave y limitador con anticipo
    e = np.sqrt(sosfiltfilt(butter(1, 9, fs=SR, output='sos'), (m ** 2).mean(1)).clip(1e-10)); ref = np.sqrt(np.mean(m ** 2)); m *= np.minimum(1, (ref * 1.15 / e) ** .35)[:, None]; m *= db(-15) / np.sqrt(np.mean(m ** 2))
    tope = db(-2.6); pk = np.abs(m).max(1); la = int(.004 * SR); alto = np.lib.stride_tricks.sliding_window_view(np.pad(pk, (la, la)), 2 * la + 1).max(1); gl = np.minimum(1, tope / np.maximum(alto, 1e-9)); gl = np.minimum(gl, sosfiltfilt(butter(1, 40, fs=SR, output='sos'), gl)); m *= gl[:, None]
    return m, inf, float(np.mean(gl < .98))

def guarda(nombre):
    m, inf, lim = mezcla(nombre); sal = os.path.join(AQUI, 'sonido', nombre + '.m4a'); os.makedirs(os.path.dirname(sal), exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        w = os.path.join(tmp, 'x.wav')
        with wave.open(w, 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(m, -1, 1) * 32767).astype('<i2').tobytes())
        r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', w, '-af', 'loudnorm=I=-14.5:TP=-2:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; j = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-af', f"loudnorm=I=-14.5:TP=-2:LRA=11:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}", '-ar', str(SR), '-c:a', 'aac', '-b:a', '160k', sal], check=True)
    niv = ' · '.join(f"{k} {20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9):.1f}" for k, x in inf.items())
    print(f"✓ {nombre} {len(m) / SR:.2f} s · {niv} · limitador {100 * lim:.1f} %", flush=True)

if __name__ == '__main__':
    for n in sys.argv[1:] or ['tres-90', 'tres-120', 'mapa-90', 'muro-120', 'como-90']: guarda(n)
