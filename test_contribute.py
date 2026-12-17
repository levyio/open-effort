# SPDX-License-Identifier: GPL-3.0-only
"""Offline regression tests. No account, external libraries or network."""
import base64
import io
import json
from pathlib import Path
import unittest
from unittest.mock import patch
from datetime import datetime, timezone
import contribute as app

BASE = Path(__file__).parent
NOW = datetime(2026, 12, 17, 15, tzinfo=timezone.utc)
SHA = "a" * 40


def comment(day, user=1, op="/claim", cid=1):
    return {"body": op, "updated_at": f"2026-12-{day}T15:00:00Z",
            "user": {"id": user}, "id": cid}


class Participation(unittest.TestCase):
    def setUp(self):
        self.md = "\n".join(f"| [#{n}]({app.HOME}/issues/{n}) | {area} | {m} | Example |"
                            for n, area, m in [(1, "software", 25), (2, "language", 10)])
        self.data = [{"number": n, "state": "open", "labels": [], "assignees": [],
                      "comments": 0} for n in (1, 2)]
        self.comments = []

    def get(self, path):
        if path == "/branches/main":
            return {"commit": {"sha": SHA}}
        if path == "/contents/PROGRESS.md?ref=" + SHA:
            return {"content": base64.b64encode(self.md.encode()), "encoding": "base64"}
        if path == "/issues?state=open&per_page=100&page=1":
            return self.data
        if path == "/issues/1/comments?per_page=100&page=1":
            return self.comments
        raise AssertionError(path)

    def choose(self, **kwargs):
        return app.choose(fetch=self.get, now=NOW, **kwargs)

    def test_map_and_portable_guide(self):
        rows = list(app.progress((BASE / "PROGRESS.md").read_text(encoding="utf-8")))
        self.assertEqual(len(rows), len({r[0] for r in rows}))
        guide = (BASE / "AGENTS.md").read_text(encoding="utf-8")
        for heading in ("Question", "Starting thesis", "Independence", "Participation",
                        "One offline step", "Work map", "Coordination", "Handoff", "Review"):
            self.assertIn("## " + heading + "\n", guide)
        for number, *_ in rows:
            self.assertIn(f"- #{number} · ", guide)
        for vendor in ("CLAUDE.md", "GEMINI.md", ".github/copilot-instructions.md"):
            self.assertFalse((BASE / vendor).exists())

    def test_offline_handoff(self):
        with patch.object(app, "urlopen", side_effect=AssertionError("network")), \
                patch("sys.stdout", new_callable=io.StringIO) as out:
            self.assertEqual(app.main(["offline", "--json"]), 0)
            result = json.loads(out.getvalue())
            self.assertFalse(result["live_verified"])
            self.assertIn("5 minutes", result["step"])
            self.assertIn("next step", result["handoff"])

    def test_cross_project_priority_and_budget(self):
        def fetch(path, repo=app.REPO):
            if repo != app.REPO:
                if path.startswith("/contents/AGENTS.md"):
                    return {"content": base64.b64encode(b"test guide"), "encoding": "base64"}
                if path.startswith("/contents/"):
                    queue = self.md.replace(app.REPO, repo)
                    if repo == "team/priority":
                        queue = queue.splitlines()[0]
                    return {"content": base64.b64encode(queue.encode()), "encoding": "base64"}
                return self.get(path)
            if path == "/branches/main":
                return self.get(path)
            if path.startswith("/issues?"):
                return [{"number": 1, "reactions": {"+1": 3}},
                        {"number": 2, "reactions": {"+1": 5}}]
            entries = [{"repo": "team/second", "ballot": 1},
                       {"repo": "team/priority", "ballot": 2}]
            for entry in entries:
                entry["guide_sha256"] = app.hashlib.sha256(b"test guide").hexdigest()
            return {"content": base64.b64encode(json.dumps(entries).encode()), "encoding": "base64"}
        top = app.directory(fetch=fetch, now=NOW)
        self.assertEqual(top["project"], "team/priority")
        self.assertIn("team/priority", app.brief(top))
        self.assertEqual(app.directory(minutes=10, fetch=fetch, now=NOW)["project"], "team/second")
        self.assertEqual(app.directory(minutes=5, fetch=fetch, now=NOW)["status"], "no_match")
        with self.assertRaises(ValueError):
            app.directory(fetch=lambda path: [] if path.startswith("/issues?") else fetch(path))


    def test_agent_selects_one_and_skips_private_drafts(self):
        with patch.object(app, "urlopen", side_effect=AssertionError("network")):
            first = app.next_packet("any", 15, offline=True)
            nxt = app.next_packet("any", 15, offline=True, previous={first["id"]})
            self.assertNotEqual(first['id'], nxt['id'])
            self.assertFalse(first["public_write"])
            self.assertIn("## Handoff", first["guide"])
            self.assertEqual(app.next_packet("unknown", 1, offline=True)["status"], "no_match")
        self.assertEqual(app.choose(fetch=self.get,skip={app.REPO+"#1"})["skill"], "language")

    def test_budget_and_order(self):
        self.assertEqual(self.choose()["skill"], "software")
        self.assertEqual(self.choose(minutes=15)["skill"], "language")
        self.assertEqual(self.choose(skill="language")["minutes"], 10)
        self.assertEqual(self.choose(minutes=5)["status"], "no_match")

    def test_unavailable(self):
        for attrs in [{"assignees": [1]}, {"state": "closed"}, {"labels": [{"name": "Blocked"}]}]:
            with patch.dict(self.data[0], attrs):
                self.assertEqual(self.choose()["skill"], "language")

    def test_review(self):
        self.data.append({"state": "open", "pull_request": {}, "title": "Refs #10", "body": None})
        self.assertEqual(self.choose()["skill"], "software")
        self.data[-1]["body"] = "Refs #1"
        self.assertEqual(self.choose()["skill"], "language")

    def test_reservations(self):
        self.data[0]["comments"] = 1
        self.comments = [comment(16)]
        self.assertEqual(self.choose()["skill"], "language")
        self.comments = [comment(15)]
        self.assertEqual(self.choose()["skill"], "software")
        self.assertTrue(app.active_claim([comment(16), comment(17, 2, "/release")], NOW))
        self.assertFalse(app.active_claim([comment(16), comment(16, 2, cid=2),
                                          comment(17, 1, "/release")], NOW))

    def test_incomplete(self):
        self.data[0]["comments"] = 2
        with self.assertRaises(ValueError):
            self.choose()
        self.md = "missing map"
        with self.assertRaises(ValueError):
            self.choose()

    def test_silence(self):
        with patch.object(app, "check") as work, patch("sys.stdin.isatty", return_value=False):
            for args in [[], ["none"], ["schedule"]]:
                app.main(args)
            work.assert_not_called()

    def test_cancel_and_schedule(self):
        with patch("sys.stdin.isatty", return_value=True), patch.object(app, "check") as work, \
                patch("sys.stdout", new_callable=io.StringIO), patch("builtins.input",
                side_effect=["", "2", "d", "", "2", "w", "START"]):
            app.main([])
            app.main(["schedule"])
            work.assert_not_called()
            with patch("time.sleep", side_effect=KeyboardInterrupt) as pause:
                with self.assertRaises(KeyboardInterrupt):
                    app.main(["schedule"])
                pause.assert_called_once_with(604800)
                work.assert_called_once()

    def test_network_failure(self):
        with patch.object(app, "choose", side_effect=OSError), patch("sys.stderr", io.StringIO()), \
                patch("sys.stdout", new_callable=io.StringIO) as out:
            self.assertEqual(app.main(["once", "--json"]), 1)
            self.assertEqual(json.loads(out.getvalue())["status"], "unverified")


    @unittest.skipUnless(__import__('os').name == 'posix', 'Executable adapter test uses a POSIX shebang')
    def test_isolated_design_handoff(self):
        import os
        import shutil
        import sys
        import tempfile
        import subprocess
        with tempfile.TemporaryDirectory() as work:
            folder = Path(work)
            for name in ('AGENTS.md', 'contribute.py'):
                shutil.copyfile(BASE / name, folder / name)
            adapter = folder / 'adapter'
            adapter.write_text('#!' + sys.executable + '\n' + '''
import json, os, sys
from pathlib import Path
packet = json.load(sys.stdin)
assert packet['spend'] == 0 and not packet['live_verified'] and not packet['public_write']
assert packet['time_cap_minutes'] == 5 and packet['skill'] == 'design'
assert '## Handoff' in packet['guide'] and 'PRIVATE_SENTINEL' not in os.environ
assert not list(Path.cwd().iterdir())
print("Fixture for a private test only. Next step: human review of " + packet['task'])
''', encoding='utf-8')
            adapter.chmod(0o700)
            home = folder / 'private'
            def run():
                output = subprocess.check_output(
                    [sys.executable, 'contribute.py', 'offline', '--skill', 'design', '--minutes', '5',
                     '--agent', str(adapter)], cwd=folder, text=True,
                    env={**os.environ, 'HOME': str(home), 'PRIVATE_SENTINEL': 'example'})
                return json.loads(output)
            for number in (17, 19):
                result = run()
                self.assertEqual(result['id'], app.REPO+'#'+str(number))
                self.assertFalse(result['published'])
                self.assertIn('human review', Path(result['saved']).read_text(encoding='utf-8'))
            self.assertEqual(run()['status'], 'no_match')
            self.assertEqual(len(list(home.rglob('*.md'))), 2)
            self.assertFalse(list(home.rglob('*.pending')))

if __name__ == "__main__":
    unittest.main()
