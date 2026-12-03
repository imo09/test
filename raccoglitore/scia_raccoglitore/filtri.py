"""Ingresso pulito (istruzioni 0.2, punti 14-15): prefissi, suffissi e scarti sul titolo."""
import re

_EMOJI = re.compile("[\U0001F000-\U0001FAFF☀-➿️]+")


def _voce(v):
    """Una voce tutta minuscola vale anche con le maiuscole; le altre solo come sono scritte."""
    flag = re.I if v == v.lower() else 0
    return re.compile(r"(?<![\w])" + re.escape(v) + (r"(?![\w])" if v[-1:].isalnum() else ""), flag)


class Filtri:
    def __init__(self, escl, parole_min):
        self.sport = [_voce(v) for v in escl["sport"]]
        self.seri = [_voce(v) for v in escl["seri"]]
        self.programmi = [_voce(v) for v in escl["programmi"]] + [re.compile(s) for s in escl["schemi"]]
        self.prefissi = re.compile(r"^\s*(?:" + "|".join(escl["prefissi"]) + r")\s*", re.I)
        self.parole_min = parole_min

    def titolo(self, t, suffissi=()):
        t = _EMOJI.sub("", t).strip()
        t = self.prefissi.sub("", t)
        for s in suffissi:
            if t.endswith(s):
                t = t[: -len(s)].rstrip()
        return t

    def scarto(self, t):
        """Motivo dello scarto oppure None."""
        if any(r.search(t) for r in self.programmi):
            return "programmi"
        if any(r.search(t) for r in self.sport) and not any(r.search(t) for r in self.seri):
            return "sport"
        if len(re.findall(r"\w+", t)) < self.parole_min:
            return "corti"
        return None
