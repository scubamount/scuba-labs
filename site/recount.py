"""Count the saved answers for 'When should a model ask for help?' (v1).

Save decide.json beside this file and run python3 recount.py. No network or model.
Code: Apache-2.0. Data: SNLI by Bowman, Angeli, Potts and Manning (2015),
adapted to yes/no with saved predictions, CC BY-SA 4.0.
https://scubalabs.pages.dev/research/answer-or-review/
"""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path


EXPECTED = '9c88556593beb34a20e3912566995baabf361959c0a5b306ec402f2489bb708b'


def outcome(label, answer):
    if answer == '?':
        return 'review'
    return 'right' if answer == label else 'wrong'


def recount(data):
    labels = [pair[0] for pair in data['pairs']]
    for model in data['models']:
        changes = Counter((outcome(label, before), outcome(label, after))
                          for label, before, after in zip(labels, model['alone'], model['said']))
        print(model['name'])
        print('Rule\tRight\tWrong\tReview\tWrong yes\tWrong no')
        for index, rule in enumerate(('Alone', 'Decide')):
            totals = Counter()
            for pair, count in changes.items():
                totals[pair[index]] += count
            answers = model['alone' if index == 0 else 'said']
            wrong_yes = sum(answer == 'y' and label == 'n' for label, answer in zip(labels, answers))
            print(rule, totals['right'], totals['wrong'], totals['review'],
                  wrong_yes, totals['wrong'] - wrong_yes, sep='\t')
        print('Wrong to review:', changes['wrong', 'review'])
        print('Right to review:', changes['right', 'review'])
        print('Wrong to right:', changes['wrong', 'right'])
        print('Right to wrong:', changes['right', 'wrong'])
        print()


if __name__ == '__main__':
    try:
        saved = Path(__file__).with_name('decide.json').read_bytes()
    except FileNotFoundError:
        raise SystemExit('Save decide.json in the same folder as recount.py.')
    if sha256(saved).hexdigest() != EXPECTED:
        raise SystemExit('The SHA-256 does not match v1. Download the original decide.json again.')
    recount(json.loads(saved))
